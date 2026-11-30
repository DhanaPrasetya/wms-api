import type { purchaseOrders } from '../../../../database/schema/purchase_orders';
import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const PURCHASE_ORDER_REPOSITORY_PORT: unique symbol = Symbol(
  'PURCHASE_ORDER_REPOSITORY_PORT',
);

export type PurchaseOrderData = typeof purchaseOrders.$inferSelect;
export type PurchaseOrderDataReturn = PurchaseOrderData;

export type PurchaseOrderInsertData = Pick<
  PurchaseOrderData,
  'po_number' | 'supplier_name' | 'status'
>;

export interface PurchaseOrderRepositoryInterface {
  index(): Promise<PurchaseOrderData[]>;
  insertPurchaseOrder(
    data: PurchaseOrderInsertData,
    tx?: DatabaseTransaction,
  ): Promise<PurchaseOrderDataReturn>;
}
