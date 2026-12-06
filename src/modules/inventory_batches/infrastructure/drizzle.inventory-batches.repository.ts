import {
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  BatchInsertParams,
  InventoryBatchData,
  InventoryBatchesRepositoryInterface,
} from '../domain/port/inventory-batches.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';

@Injectable()
export class DrizzleInventoryBatchesRepository implements InventoryBatchesRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InventoryBatchData[]> {
    throw new Error('Not implemented');
  }

  async batchInsert(
    params: BatchInsertParams,
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      return await executor
        .insert(schema.inventoryBatches)
        .values(params)
        .returning();
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23503 ') {
          throw new UnprocessableEntityException(
            'One or more po id or product id do not exist in the system.',
          );
        }
      }
      throw error;
    }
  }
}
