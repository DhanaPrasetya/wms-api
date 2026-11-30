import type { invoices } from '../../../../database/schema/invoices';

export const INVOICE_REPOSITORY_PORT: unique symbol = Symbol(
  'INVOICE_REPOSITORY_PORT',
);

export type InvoiceData = typeof invoices.$inferSelect;

export interface InvoiceRepositoryInterface {
  index(): Promise<InvoiceData[]>;
}
