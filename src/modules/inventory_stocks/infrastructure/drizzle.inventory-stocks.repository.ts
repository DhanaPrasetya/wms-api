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
} from '../domain/port/inventory-stocks.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';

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

      await executor.insert(schema.inventoryStock).values(data);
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
}
