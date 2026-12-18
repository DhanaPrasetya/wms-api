import {
  Inject,
  Injectable,
  NotFoundException,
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
  InventoryStockBatchUpdateParams,
} from '../domain/port/inventory-stocks.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { and, eq, inArray, sql } from 'drizzle-orm';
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

        if (errorCode === '23503') {
          throw new UnprocessableEntityException(
            'One or more location id or batch id do not exist in the system.',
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

  public async batchFetchByIds(
    ids: string[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryStockData[]> {
    if (ids.length === 0) {
      return [];
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    const uniqueIds: string[] = [...new Set(ids)];

    const rows: InventoryStockData[] = await executor
      .select()
      .from(schema.inventoryStocks)
      .where(inArray(schema.inventoryStocks.id, uniqueIds));

    if (rows.length !== uniqueIds.length) {
      const foundIds: Set<string> = new Set(
        rows.map((row: InventoryStockData): string => row.id),
      );
      const missingIds: string[] = uniqueIds.filter(
        (id: string): boolean => !foundIds.has(id),
      );

      throw new NotFoundException(
        `Inventory stock IDs not found: ${missingIds.join(', ')}`,
      );
    }

    return rows;
  }

  public async batchFindByBatchIdsAtLocation(
    batchIds: string[],
    locationId: string,
    tx?: DatabaseTransaction,
  ): Promise<InventoryStockData[]> {
    if (batchIds.length === 0) {
      return [];
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    const uniqueBatchIds: string[] = [...new Set(batchIds)];
    const rows: InventoryStockData[] = await executor
      .select()
      .from(schema.inventoryStocks)
      .where(
        and(
          inArray(schema.inventoryStocks.batch_id, uniqueBatchIds),
          eq(schema.inventoryStocks.location_id, locationId),
        ),
      );

    return rows;
  }

  public async batchUpdate(
    data: InventoryStockBatchUpdateParams[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryStockData[]> {
    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }

    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    // Deduplicate by ID (merging later entries if duplicate IDs are passed)
    const itemsById: Map<string, InventoryStockBatchUpdateParams> = new Map<
      string,
      InventoryStockBatchUpdateParams
    >();

    for (const item of data) {
      const existing: InventoryStockBatchUpdateParams | undefined =
        itemsById.get(item.id);
      itemsById.set(item.id, existing ? { ...existing, ...item } : item);
    }

    const items: InventoryStockBatchUpdateParams[] = [...itemsById.values()];

    const locationIdCase: SQL = sql`CASE ${schema.inventoryStocks.id}
      ${sql.join(
        items.map((item: InventoryStockBatchUpdateParams): SQL =>
          item.location_id !== undefined
            ? sql`WHEN ${item.id} THEN ${item.location_id}`
            : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.location_id}`,
        ),
        sql` `,
      )}
      ELSE ${schema.inventoryStocks.location_id}
    END`;

    const batchIdCase: SQL = sql`CASE ${schema.inventoryStocks.id}
      ${sql.join(
        items.map((item: InventoryStockBatchUpdateParams): SQL =>
          item.batch_id !== undefined
            ? sql`WHEN ${item.id} THEN ${item.batch_id}`
            : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.batch_id}`,
        ),
        sql` `,
      )}
      ELSE ${schema.inventoryStocks.batch_id}
    END`;

    const quantityOnHandCase: SQL = sql`CASE ${schema.inventoryStocks.id}
      ${sql.join(
        items.map((item: InventoryStockBatchUpdateParams): SQL =>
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
        items.map((item: InventoryStockBatchUpdateParams): SQL =>
          item.reserved_quantity !== undefined
            ? sql`WHEN ${item.id} THEN ${item.reserved_quantity}`
            : sql`WHEN ${item.id} THEN ${schema.inventoryStocks.reserved_quantity}`,
        ),
        sql` `,
      )}
      ELSE ${schema.inventoryStocks.reserved_quantity}
    END`;

    const stockIds: string[] = items.map(
      (item: InventoryStockBatchUpdateParams): string => item.id,
    );

    try {
      const updated: InventoryStockData[] = await executor
        .update(schema.inventoryStocks)
        .set({
          location_id: locationIdCase,
          batch_id: batchIdCase,
          quantity_on_hand: quantityOnHandCase,
          reserved_quantity: reservedQuantityCase,
          updated_at: new Date(),
        })
        .where(inArray(schema.inventoryStocks.id, stockIds))
        .returning();

      if (updated.length !== items.length) {
        const updatedIds: Set<string> = new Set(
          updated.map((row: InventoryStockData): string => row.id),
        );
        const missingIds: string[] = stockIds.filter(
          (id: string): boolean => !updatedIds.has(id),
        );

        throw new NotFoundException(
          `Inventory stock IDs not found: ${missingIds.join(', ')}`,
        );
      }

      return updated;
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23503') {
          throw new UnprocessableEntityException(
            'One or more location_id or batch_id values do not exist in the system.',
          );
        }

        if (errorCode === '23505') {
          throw new UnprocessableEntityException(
            'The same batch_id cannot be assigned to the same location_id for multiple inventory stocks.',
          );
        }
      }
      throw error;
    }
  }
}
