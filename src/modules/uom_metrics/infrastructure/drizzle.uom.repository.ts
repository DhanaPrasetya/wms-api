import {
  Injectable,
  Inject,
  UnprocessableEntityException,
} from '@nestjs/common';
import { and, inArray, isNull, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema/index';
import { ConflictException } from '@nestjs/common';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { SQL } from 'drizzle-orm/sql';

import {
  UomInsertData,
  UomPriceSellingPriceUpdateDataPayload,
  UomRepositoryInterface,
} from '../domain/port/uom.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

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
}
