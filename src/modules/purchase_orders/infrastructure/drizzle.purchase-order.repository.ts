import {
  ConflictException,
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { DATABASE } from '../../../database/database.module';
import { database } from '../../../database/config/drizzleConnection';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import * as schema from '../../../database/schema';
import type {
  PurchaseOrderData,
  PurchaseOrderInsertData,
  PurchaseOrderRepositoryInterface,
  PurchaseOrderDataSchema,
} from '../domain/port/purchase-order.repository.port';
import { eq } from 'drizzle-orm';

@Injectable()
export class DrizzlePurchaseOrderRepository implements PurchaseOrderRepositoryInterface {
  constructor(@Inject(DATABASE) private readonly db: typeof database) {}

  public async index(): Promise<PurchaseOrderData[]> {
    return this.db.select().from(schema.purchaseOrders);
  }

  public async insertPurchaseOrder(
    data: PurchaseOrderInsertData,
    tx?: DatabaseTransaction,
  ): Promise<PurchaseOrderData> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
      const [purchaseOrder] = await executor
        .insert(schema.purchaseOrders)
        .values(data)
        .returning();

      if (!purchaseOrder) {
        throw new Error('Purchase order insert returned no row');
      }

      return purchaseOrder;
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;
        if (errorCode === '23505') {
          throw new ConflictException('Purchase order number already exists');
        }
        if (errorCode === '23503') {
          throw new BadRequestException(
            'Purchase order references a record that does not exist',
          );
        }
      }

      throw error;
    }
  }

  public async updatePurchaseOrderStatus(
    poNumber: string,
    status: string,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const updated: object[] = await executor
      .update(schema.purchaseOrders)
      .set({ status })
      .where(eq(schema.purchaseOrders.po_number, poNumber))
      .returning({ id: schema.purchaseOrders.id });

    if (updated.length === 0) {
      throw new BadRequestException('Purchase order does not exist');
    }
  }

  public async findByPoNumber(
    poNumber: string,
    tx?: DatabaseTransaction,
  ): Promise<PurchaseOrderData | null> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    const [purchaseOrder]: PurchaseOrderDataSchema[] = await executor
      .select()
      .from(schema.purchaseOrders)
      .where(eq(schema.purchaseOrders.po_number, poNumber))
      .limit(1);

    return purchaseOrder ?? null;
  }
}
