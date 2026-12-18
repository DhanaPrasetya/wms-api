import type { purchaseOrderItems } from '../../../../database/schema/purchase_order_items';
import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const PURCHASE_ORDER_ITEMS_REPOSITORY_PORT: unique symbol = Symbol(
  'PURCHASE_ORDER_ITEMS_REPOSITORY_PORT',
);

export type PurchaseOrderItemData = typeof purchaseOrderItems.$inferSelect;

export type PurchaseOrderItemInsertData = Pick<
  PurchaseOrderItemData,
  'po_id' | 'product_id' | 'uom_id' | 'expected_quantity'
>;

export interface PurchaseOrderItemsRepositoryInterface {
  index(): Promise<PurchaseOrderItemData[]>;
  batchInsert(
    items: PurchaseOrderItemInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
  batchIncrement(
    purchaseOrderId: string,
    items: {
      product_id: string;
      uom_id: string;
      received_quantity: number;
    }[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
