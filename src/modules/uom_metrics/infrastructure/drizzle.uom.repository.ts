import {
  Injectable,
  Inject,
  UnprocessableEntityException,
} from '@nestjs/common';
import { and, inArray, isNull, sql, eq, asc, gt } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema/index';
import { ConflictException } from '@nestjs/common';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { SQL } from 'drizzle-orm/sql';
import type {
  UomData,
  UomDataWithProductAndStocks,
  UomInsertData,
  UomPriceSellingPriceUpdateDataPayload,
  UomRepositoryInterface,
} from '../domain/port/uom.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

type UomWithProductAndBatchStockRow = Pick<
  UomDataWithProductAndStocks,
  | 'id'
  | 'barcode'
  | 'barcode_type'
  | 'uom_name'
  | 'multiplier'
  | 'selling_price'
  | 'metric_name'
  | 'is_base_uom'
> & {
  productId: string;
  productName: string;
  batchId: string | null;
  batchExpDate: Date | null;
  stockId: string | null;
  stockQuantityOnHand: number | null;
  stockReservedQuantity: number | null;
};

@Injectable()
export default class DrizzleUomRepository implements UomRepositoryInterface {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  public async batchInsert(
    uoms: UomInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

      await executor.insert(schema.uomMetrics).values(uoms); // batch insert the UOM metrics into the database
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23505') {
          throw new ConflictException(
            'One or more UOM barcodes already exist in the system.',
          );
        }

        if (errorCode === '23503 ') {
          throw new UnprocessableEntityException(
            'One or more product id do not exist in the system.',
          );
        }
      }
      throw error;
    }
  }

  public async isDuplicateUomBarcodeExist(
    barcodes: string[],
    trx?: DatabaseTransaction,
  ): Promise<boolean> {
    if (barcodes.length === 0) {
      return false;
    }

    const executor: typeof this.db | DatabaseTransaction = trx ?? this.db;

    const existingUom: { id: string }[] = await executor
      .select({ id: schema.uomMetrics.id })
      .from(schema.uomMetrics)
      .where(inArray(schema.uomMetrics.barcode, barcodes))
      .limit(1);

    return existingUom.length > 0;
  }

  public async isUomExist(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    const uniqueUomIds: string[] = [...new Set(uomIds)];
    if (uniqueUomIds.length === 0) {
      return false;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    const existingUoms: { id: string }[] = await executor
      .select({ id: schema.uomMetrics.id })
      .from(schema.uomMetrics)
      .where(
        and(
          inArray(schema.uomMetrics.id, uniqueUomIds),
          isNull(schema.uomMetrics.deleted_at),
        ),
      );

    return existingUoms.length === uniqueUomIds.length;
  }

  public async batchUpdateSellingPrice(
    uoms: UomPriceSellingPriceUpdateDataPayload,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (uoms.length === 0) {
      return;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const sellingPriceCase: SQL = sql`CASE ${schema.uomMetrics.id}
      ${sql.join(
        uoms.map((item) => sql`WHEN ${item.id} THEN ${item.selling_price}`),
        sql` `,
      )}
      ELSE ${schema.uomMetrics.selling_price}
    END`;

    const updated: { id: string }[] = await executor
      .update(schema.uomMetrics)
      .set({
        selling_price: sellingPriceCase,
      })
      .where(
        inArray(
          schema.uomMetrics.id,
          uoms.map((item) => item.id),
        ),
      )
      .returning({ id: schema.uomMetrics.id });

    if (updated.length !== uoms.length) {
      throw new UnprocessableEntityException(
        'One or more UOM id do not exist in the system.',
      );
    }
  }

  public async batchFetchUomData(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomData[]> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    return await executor
      .select({
        id: schema.uomMetrics.id,
        barcode: schema.uomMetrics.barcode,
        barcode_type: schema.uomMetrics.barcode_type,
        uom_name: schema.uomMetrics.uom_name,
        multiplier: schema.uomMetrics.multiplier,
        selling_price: schema.uomMetrics.selling_price,
        metric_name: schema.uomMetrics.metric_name,
        is_base_uom: schema.uomMetrics.is_base_uom,
      })
      .from(schema.uomMetrics)
      .where(
        and(
          inArray(schema.uomMetrics.id, uomIds),
          isNull(schema.uomMetrics.deleted_at),
        ),
      );
  }

  public async batchFetchProductsStockWithClosestFutureExpDate(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomDataWithProductAndStocks[]> {
    if (uomIds.length === 0) {
      return [];
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    // 1. Subquery: pick 1 future batch per product_id with the closest exp_date
    // Format current local date (WIB / Asia/Jakarta) as 'YYYY-MM-DD'
    const today: string = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Asia/Jakarta',
    });

    // eslint-disable-next-line
    const closestBatches: any = executor
      .selectDistinctOn([schema.inventoryBatches.product_id], {
        id: schema.inventoryBatches.id,
        product_id: schema.inventoryBatches.product_id,
        exp_date: schema.inventoryBatches.exp_date,
      })
      .from(schema.inventoryBatches)
      .where(gt(schema.inventoryBatches.exp_date, today))
      .orderBy(
        asc(schema.inventoryBatches.product_id),
        asc(schema.inventoryBatches.exp_date),
        asc(schema.inventoryBatches.id),
      )
      .as('closest_batches');

    // 2. Join UOM -> Product -> Closest Future Batch -> Inventory Stock
    const rows: UomWithProductAndBatchStockRow[] = await executor
      .select({
        id: schema.uomMetrics.id,
        barcode: schema.uomMetrics.barcode,
        barcode_type: schema.uomMetrics.barcode_type,
        uom_name: schema.uomMetrics.uom_name,
        multiplier: schema.uomMetrics.multiplier,
        selling_price: schema.uomMetrics.selling_price,
        metric_name: schema.uomMetrics.metric_name,
        is_base_uom: schema.uomMetrics.is_base_uom,
        productId: schema.products.id,
        productName: schema.products.name,
        batchId: closestBatches.id,
        batchExpDate: closestBatches.exp_date,
        stockId: schema.inventoryStock.id,
        stockQuantityOnHand: schema.inventoryStock.quantity_on_hand,
        stockReservedQuantity: schema.inventoryStock.reserved_quantity,
      })
      .from(schema.uomMetrics)
      .innerJoin(
        schema.products,
        eq(schema.uomMetrics.product_id, schema.products.id),
      )
      .leftJoin(
        closestBatches,
        eq(closestBatches.product_id, schema.products.id),
      )
      .leftJoin(
        schema.inventoryStock,
        eq(schema.inventoryStock.batch_id, closestBatches.id),
      )
      .where(
        and(
          inArray(schema.uomMetrics.id, uomIds),
          isNull(schema.uomMetrics.deleted_at),
        ),
      );

    const uomsById: Map<string, UomDataWithProductAndStocks> = new Map<
      string,
      UomDataWithProductAndStocks
    >();

    for (const row of rows) {
      let uom: UomDataWithProductAndStocks | undefined = uomsById.get(row.id);

      if (!uom) {
        uom = {
          id: row.id,
          barcode: row.barcode,
          barcode_type: row.barcode_type,
          uom_name: row.uom_name,
          multiplier: row.multiplier,
          selling_price: row.selling_price,
          metric_name: row.metric_name,
          is_base_uom: row.is_base_uom,
          product: {
            id: row.productId,
            name: row.productName,
            inventory_batches:
              row.batchId !== null
                ? {
                    id: row.batchId,
                    exp_date: row.batchExpDate,
                    inventory_stocks: [],
                  }
                : null,
          },
        };
        uomsById.set(row.id, uom);
      }

      if (
        row.stockId !== null &&
        row.stockQuantityOnHand !== null &&
        row.stockReservedQuantity !== null
      ) {
        uom.product.inventory_batches?.inventory_stocks.push({
          id: row.stockId,
          quantity_on_hand: row.stockQuantityOnHand,
          reserved_quantity: row.stockReservedQuantity,
        });
      }
    }

    return [...uomsById.values()];
  }
}
