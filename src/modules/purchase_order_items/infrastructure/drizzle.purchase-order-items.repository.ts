import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { DATABASE } from '../../../database/database.module';
import { database } from '../../../database/config/drizzleConnection';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import * as schema from '../../../database/schema';
import type {
  PurchaseOrderItemData,
  PurchaseOrderItemInsertData,
  PurchaseOrderItemsRepositoryInterface,
} from '../domain/port/purchase-order-items.repository.port';

@Injectable()
export class DrizzlePurchaseOrderItemsRepository implements PurchaseOrderItemsRepositoryInterface {
  constructor(@Inject(DATABASE) private readonly db: typeof database) {}

  async index(): Promise<PurchaseOrderItemData[]> {
    return this.db.select().from(schema.purchaseOrderItems);
  }

  async batchInsert(
    items: PurchaseOrderItemInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
      await executor.insert(schema.purchaseOrderItems).values(items);
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;
        if (errorCode === '23505') {
          throw new ConflictException(
            'Duplicate product and UOM in purchase order items',
          );
        }
        if (errorCode === '23503') {
          throw new BadRequestException(
            'Purchase order items reference a product, UOM, or purchase order that does not exist',
          );
        }
      }

      throw error;
    }
  }
}
