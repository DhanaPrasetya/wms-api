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

export type PurchaseOrderDataSchema = {
  id: string;
  po_number: string;
  supplier_name: string;
  status: string;
  created_at: Date;
  updated_at: Date | null;
};

export interface PurchaseOrderRepositoryInterface {
  index(): Promise<PurchaseOrderData[]>;
  insertPurchaseOrder(
    data: PurchaseOrderInsertData,
    tx?: DatabaseTransaction,
  ): Promise<PurchaseOrderDataReturn>;
  findByPoNumber(
    poNumber: string,
    tx?: DatabaseTransaction,
  ): Promise<PurchaseOrderDataSchema | null>;
  updatePurchaseOrderStatus(
    poNumber: string,
    status: string,
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
