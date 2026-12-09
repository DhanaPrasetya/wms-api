import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  OrderData,
  OrderDataInsert,
  OrderDataWithRelations,
  OrderRepositoryInterface,
} from '../domain/port/order.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { OrderStatusEnum } from '../../../enums/orderStatus';
import { eq, and, isNull } from 'drizzle-orm';

interface OrderWithRelationsRow {
  orderId: string;
  orderStatus: string;
  orderNumber: string;
  orderCreatedAt: Date;
  orderDeletedAt: Date | null;
  orderedItemId: string | null;
  allocationId: string | null;
  allocationInventoryStockId: string | null;
  allocationQuantity: number | null;
}

@Injectable()
export class DrizzleOrderRepository implements OrderRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<OrderData[]> {
    throw new Error('Not implemented');
  }

  async insert(
    param: OrderDataInsert,
    tx?: DatabaseTransaction,
  ): Promise<OrderData> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const rows: (typeof schema.orders.$inferSelect)[] = await executor
      .insert(schema.orders)
      .values({
        status: param.status as typeof schema.orders.$inferInsert.status,
        order_number: param.order_number,
      })
      .returning();

    const createdOrder: typeof schema.orders.$inferSelect | undefined = rows[0];

    if (!createdOrder) {
      throw new InternalServerErrorException('Failed to create order.');
    }

    return {
      ...createdOrder,
      status: createdOrder.status as OrderStatusEnum,
    };
  }

  async findByOrderNumberWithRelations(
    orderNumber: string,
    tx?: DatabaseTransaction,
  ): Promise<OrderDataWithRelations | null> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const rows: OrderWithRelationsRow[] = await executor
      .select({
        orderId: schema.orders.id,
        orderStatus: schema.orders.status,
        orderNumber: schema.orders.order_number,
        orderCreatedAt: schema.orders.created_at,
        orderDeletedAt: schema.orders.deleted_at,
        orderedItemId: schema.orderedItems.id,
        allocationId: schema.orderItemAllocations.id,
        allocationInventoryStockId:
          schema.orderItemAllocations.inventory_stock_id,
        allocationQuantity: schema.orderItemAllocations.quantity,
      })
      .from(schema.orders)
      .leftJoin(
        schema.orderedItems,
        eq(schema.orderedItems.order_id, schema.orders.id),
      )
      .leftJoin(
        schema.orderItemAllocations,
        eq(schema.orderItemAllocations.ordered_item_id, schema.orderedItems.id),
      )
      .where(
        and(
          eq(schema.orders.order_number, orderNumber),
          isNull(schema.orders.deleted_at),
        ),
      );

    const firstRow: OrderWithRelationsRow | undefined = rows[0];

    if (!firstRow) {
      return null;
    }

    const order: OrderDataWithRelations = {
      id: firstRow.orderId,
      status: firstRow.orderStatus as OrderStatusEnum,
      order_number: firstRow.orderNumber,
      created_at: firstRow.orderCreatedAt,
      deleted_at: firstRow.orderDeletedAt,
      ordered_items: [],
    };

    const orderedItemsById: Map<
      string,
      OrderDataWithRelations['ordered_items'][number]
    > = new Map<string, OrderDataWithRelations['ordered_items'][number]>();

    for (const row of rows) {
      if (row.orderedItemId === null) {
        continue;
      }

      let orderedItem:
        OrderDataWithRelations['ordered_items'][number] | undefined =
        orderedItemsById.get(row.orderedItemId);

      if (!orderedItem) {
        orderedItem = {
          id: row.orderedItemId,
          order_item_allocations: [],
        };
        orderedItemsById.set(row.orderedItemId, orderedItem);
        order.ordered_items.push(orderedItem);
      }

      if (
        row.allocationId !== null &&
        row.allocationInventoryStockId !== null &&
        row.allocationQuantity !== null
      ) {
        orderedItem.order_item_allocations.push({
          id: row.allocationId,
          inventory_stock_id: row.allocationInventoryStockId,
          quantity: row.allocationQuantity,
        });
      }
    }

    return order;
  }

  async updateOrderStatusByOrderNumber(
    orderNumber: string,
    status: OrderStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const updated: { id: string }[] = await executor
      .update(schema.orders)
      .set({ status: status as typeof schema.orders.$inferInsert.status })
      .where(
        and(
          eq(schema.orders.order_number, orderNumber),
          isNull(schema.orders.deleted_at),
        ),
      )
      .returning({ id: schema.orders.id });

    if (updated.length === 0) {
      throw new NotFoundException(
        `Order with order number ${orderNumber} not found.`,
      );
    }
  }
}
