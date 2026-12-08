import {
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InventoryStockData,
  InventoryStockInsertParams,
  InventoryStocksRepositoryInterface,
  InventoryStockUpdateParams,
} from '../domain/port/inventory-stocks.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { sql, inArray } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm/sql';

@Injectable()
export class DrizzleInventoryStocksRepository implements InventoryStocksRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InventoryStockData[]> {
    throw new Error('Not implemented');
  }

  async batchInsert(
    data: InventoryStockInsertParams[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      await executor.insert(schema.inventoryStocks).values(data);
    } catch (error) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23503 ') {
          throw new UnprocessableEntityException(
            'One or more location id or product id do not exist in the system.',
          );
        }
      }
      throw error;
    }
  }

  public async batchUpdateInventoryStockQuantity(
    data: InventoryStockUpdateParams[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (!Array.isArray(data) || data.length === 0) {
      return;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const quantityOnHandCase: SQL = sql`CASE ${schema.inventoryStocks.id}
    ${sql.join(
      data.map((item: InventoryStockUpdateParams) =>
        item.quantity_on_hand !== undefined
          ? sql`WHEN ${item.id} THEN ${item.quantity_on_hand}`
          : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.quantity_on_hand}`,
      ),
      sql` `,
    )}
    ELSE ${schema.inventoryStocks.quantity_on_hand}
  END`;

    const reservedQuantityCase: SQL = sql`CASE ${schema.inventoryStocks.id}
    ${sql.join(
      data.map((item: InventoryStockUpdateParams) =>
        item.reserved_quantity !== undefined
          ? sql`WHEN ${item.id} THEN ${item.reserved_quantity}`
          : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.reserved_quantity}`,
      ),
      sql` `,
    )}
    ELSE ${schema.inventoryStocks.reserved_quantity}
  END`;

    const updated: { id: string }[] = await executor
      .update(schema.inventoryStocks)
      .set({
        quantity_on_hand: quantityOnHandCase,
        reserved_quantity: reservedQuantityCase,
      })
      .where(
        inArray(
          schema.inventoryStocks.id,
          data.map((item: InventoryStockUpdateParams) => item.id),
        ),
      )
      .returning({ id: schema.inventoryStocks.id });

    const uniqueIdsCount: number = new Set(
      data.map((item: InventoryStockUpdateParams) => item.id),
    ).size;

    if (updated.length !== uniqueIdsCount) {
      throw new UnprocessableEntityException(
        'One or more inventory stock IDs do not exist in the system.',
      );
    }
  }
}
