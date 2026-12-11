import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  StockMovementData,
  StockMovementInsertData,
  StockMovementsRepositoryInterface,
} from '../domain/port/stock-movements.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';

@Injectable()
export class DrizzleStockMovementsRepository implements StockMovementsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<StockMovementData[]> {
    throw new Error('Not implemented');
  }

  async batchInsert(
    data: StockMovementInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      const insertedData: StockMovementData[] = await executor
        .insert(schema.stockMovements)
        .values(data)
        .returning();

      if (!insertedData) {
        throw new Error('Stock movement insert returned no row');
      }
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23505') {
          throw new ConflictException(
            'Stock movement with the same batch_id and location_id code already exists!',
          );
        }

        if (errorCode === '23503') {
          throw new ConflictException('Invalid batch_id or location_id!');
        }
      }

      throw error;
    }
  }
}
