import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';
import { OrderStatusEnum } from '../../../../enums/orderStatus';

export const ORDER_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDER_REPOSITORY_PORT',
);

export interface OrderDataInsert {
  status: OrderStatusEnum;
  order_number: string;
}

export interface OrderData extends OrderDataInsert {
  id: string;
  created_at: Date;
  deleted_at?: Date | null;
}

export interface OrderDataWithRelations extends OrderData {
  ordered_items: {
    id: string;
    order_item_allocations: {
      id: string;
      inventory_stock_id: string;
      quantity: number;
    }[];
  }[];
}

export interface OrderRepositoryInterface {
  index(): Promise<OrderData[]>;
  insert(param: OrderDataInsert, tx?: DatabaseTransaction): Promise<OrderData>;
  findByOrderNumberWithRelations(
    orderNumber: string,
    tx?: DatabaseTransaction,
  ): Promise<OrderDataWithRelations | null>;
  updateOrderStatusByOrderNumber(
    orderNumber: string,
    status: OrderStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
