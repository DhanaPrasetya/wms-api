import {
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InsertOrderedItemData,
  OrderedItemData,
  OrderedItemsRepositoryInterface,
} from '../domain/port/ordered-items.repository.port';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';

@Injectable()
export class DrizzleOrderedItemsRepository implements OrderedItemsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<OrderedItemData[]> {
    throw new Error('Not implemented');
  }

  public async batchInsert(
    param: InsertOrderedItemData[],
    tx?: DatabaseTransaction,
  ): Promise<Pick<OrderedItemData, 'id'>[]> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
      return await executor
        .insert(schema.orderedItems)
        .values(
          param.map((item) => ({
            ...item,
            price_per_quantity: String(item.price_per_quantity),
            total_price: String(item.total_price),
          })),
        )
        .returning({ id: schema.orderedItems.id });
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23503 ') {
          throw new UnprocessableEntityException(
            'One or more order id or product id do not exist in the system.',
          );
        }
      }
      throw error;
    }
  }
}
