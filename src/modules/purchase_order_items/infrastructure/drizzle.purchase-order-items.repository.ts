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
import { eq, and, sql } from 'drizzle-orm';

@Injectable()
export class DrizzlePurchaseOrderItemsRepository implements PurchaseOrderItemsRepositoryInterface {
  constructor(@Inject(DATABASE) private readonly db: typeof database) {}

  public async index(): Promise<PurchaseOrderItemData[]> {
    return this.db.select().from(schema.purchaseOrderItems);
  }

  public async batchInsert(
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

  public async batchIncrement(
    purchaseOrderId: string,
    items: {
      product_id: string;
      uom_id: string;
      received_quantity: number;
    }[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (items.length === 0) return;

    const runUpdate = async (
      executor: typeof this.db | DatabaseTransaction,
    ) => {
      for (const item of items) {
        const updated: object[] = await executor
          .update(schema.purchaseOrderItems)
          .set({
            received_quantity: sql`COALESCE(${schema.purchaseOrderItems.received_quantity}, 0) + ${item.received_quantity}`,
          })
          .where(
            and(
              eq(schema.purchaseOrderItems.po_id, purchaseOrderId),
              eq(schema.purchaseOrderItems.product_id, item.product_id),
              eq(schema.purchaseOrderItems.uom_id, item.uom_id),
            ),
          )
          .returning({ id: schema.purchaseOrderItems.id });

        if (updated.length === 0) {
          throw new BadRequestException(
            `Purchase order item not found for product ${item.product_id} and UOM ${item.uom_id}`,
          );
        }
      }
    };

    try {
      if (tx) {
        await runUpdate(tx);
      } else {
        await this.db.transaction(async (newTx) => {
          await runUpdate(newTx);
        });
      }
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
        if (errorCode === '23514') {
          throw new BadRequestException(
            'Received quantity violates check constraint (must be >= 0)',
          );
        }
      }

      throw error;
    }
  }
}
