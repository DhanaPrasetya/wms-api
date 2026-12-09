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
  InventoryStockIncrementParams,
} from '../domain/port/inventory-stocks.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { sql, inArray } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm/sql';

interface AggregatedInventoryStockIncrement {
  id: string;
  quantity_on_hand: number;
  reserved_quantity: number;
}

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

  public async batchIncrementInventoryStockQuantity(
    data: InventoryStockIncrementParams[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (!Array.isArray(data) || data.length === 0) {
      return;
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    // Aggregate deltas per stock ID so duplicate IDs in `data` sum cleanly
    const aggregated: Map<string, AggregatedInventoryStockIncrement> = new Map<
      string,
      AggregatedInventoryStockIncrement
    >();

    for (const item of data) {
      const current: AggregatedInventoryStockIncrement = aggregated.get(
        item.id,
      ) ?? {
        id: item.id,
        quantity_on_hand: 0,
        reserved_quantity: 0,
      };
      current.quantity_on_hand += item.quantity_on_hand ?? 0;
      current.reserved_quantity += item.reserved_quantity ?? 0;
      aggregated.set(item.id, current);
    }

    const items: AggregatedInventoryStockIncrement[] = [...aggregated.values()];

    const quantityOnHandCase: SQL = sql`CASE ${schema.inventoryStocks.id}
      ${sql.join(
        items.map((item: AggregatedInventoryStockIncrement): SQL =>
          item.quantity_on_hand !== 0
            ? sql`WHEN ${item.id} THEN ${schema.inventoryStocks.quantity_on_hand} + ${item.quantity_on_hand}`
            : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.quantity_on_hand}`,
        ),
        sql` `,
      )}
      ELSE ${schema.inventoryStocks.quantity_on_hand}
    END`;

    const reservedQuantityCase: SQL = sql`CASE ${schema.inventoryStocks.id}
      ${sql.join(
        items.map((item: AggregatedInventoryStockIncrement): SQL =>
          item.reserved_quantity !== 0
            ? sql`WHEN ${item.id} THEN ${schema.inventoryStocks.reserved_quantity} + ${item.reserved_quantity}`
            : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.reserved_quantity}`,
        ),
        sql` `,
      )}
      ELSE ${schema.inventoryStocks.reserved_quantity}
    END`;

    const stockIds: string[] = items.map(
      (item: AggregatedInventoryStockIncrement): string => item.id,
    );

    const updated: { id: string }[] = await executor
      .update(schema.inventoryStocks)
      .set({
        quantity_on_hand: quantityOnHandCase,
        reserved_quantity: reservedQuantityCase,
      })
      .where(inArray(schema.inventoryStocks.id, stockIds))
      .returning({ id: schema.inventoryStocks.id });

    if (updated.length !== items.length) {
      throw new UnprocessableEntityException(
        'One or more inventory stock IDs do not exist in the system.',
      );
    }
  }
}
