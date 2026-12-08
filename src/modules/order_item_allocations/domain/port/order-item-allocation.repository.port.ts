import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const ORDER_ITEM_ALLOCATION_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDER_ITEM_ALLOCATION_REPOSITORY_PORT',
);

export interface OrderItemAllocationInsertData {
  ordered_item_id: string;
  inventory_stock_id: string;
  quantity: number;
}

export interface OrderItemAllocationData extends OrderItemAllocationInsertData {
  id: string;
  created_at: Date;
}

export interface OrderItemAllocationRepositoryInterface {
  index(): Promise<void>;
  batchInsert(
    data: OrderItemAllocationInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
