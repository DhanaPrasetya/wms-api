import { pgTable, uuid, timestamp, varchar, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { inventoryBatches } from './inventory_batches';
import { purchaseOrderItems } from './purchase_order_items';

export const purchaseOrders = pgTable(
  'purchase_orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    po_number: varchar('po_number', { length: 100 }).notNull().unique(), // -- "PO-2026-1130"
    supplier_name: varchar('supplier_name', { length: 255 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('OPEN'), // -- 'OPEN', 'PARTIALLY_RECEIVED', 'COMPLETED', 'CANCELLED'
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }),
  },
  (table) => [index('idx_purchase_orders_created_at').on(table.created_at)],
);

export const purchaseOrdersRelations = relations(
  purchaseOrders,
  ({ many }) => ({
    inventoryBatches: many(inventoryBatches),
    purchaseOrderItems: many(purchaseOrderItems),
  }),
);
