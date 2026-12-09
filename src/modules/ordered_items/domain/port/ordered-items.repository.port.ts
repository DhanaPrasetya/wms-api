import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const ORDERED_ITEMS_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDERED_ITEMS_REPOSITORY_PORT',
);

export interface OrderedItemData {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price_per_quantity: number;
  total_price: number;
  created_at: Date;
  updated_at: Date | null;
  deleted_at: Date | null;
}

export interface InsertOrderedItemData {
  order_id: string;
  product_id: string;
  quantity: number;
  price_per_quantity: number;
  total_price: number;
}

export interface OrderedItemsRepositoryInterface {
  index(): Promise<OrderedItemData[]>;
  batchInsert(
    param: InsertOrderedItemData[],
    tx?: DatabaseTransaction,
  ): Promise<Pick<OrderedItemData, 'id'>[]>;
}
