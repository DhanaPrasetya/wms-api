import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';
import { InvoiceStatusEnum } from '../../../../enums/invoices';

export const INVOICE_REPOSITORY_PORT: unique symbol = Symbol(
  'INVOICE_REPOSITORY_PORT',
);

export interface InsertInvoiceData {
  order_id: string;
  recipient: string;
  total_amount: string; // Using string to represent decimal values to avoid precision issues
  status: string;
  payment_method: string;
  payment_proof?: string | null;
  deadline: string;
  order_date: string;
  is_refunded: boolean;
  refund_proof?: string | null;
}

export interface InvoiceData extends InsertInvoiceData {
  id: string;
  created_at: Date;
  updated_at: Date | null;
}

export interface InvoiceRepositoryInterface {
  index(): Promise<InvoiceData[]>;
  insert(data: InsertInvoiceData, tx?: DatabaseTransaction): Promise<void>;
  updateStatusByOrderId(
    orderId: string,
    status: InvoiceStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
