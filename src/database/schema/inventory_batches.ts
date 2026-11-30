import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  unique,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { products } from './products';
import { purchaseOrders } from './purchase_orders';

export const inventoryBatches = pgTable(
  'inventory_batches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    product_id: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    po_id: uuid('po_id')
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: 'restrict' }),
    exp_date: timestamp('exp_date', { withTimezone: true }),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_inventory_batches_product_id').on(table.product_id),
    index('idx_inventory_batches_po_id').on(table.po_id),
    index('idx_exp_date').on(table.exp_date),
    unique('inventory_batches_product_id_po_id_unique').on(
      table.product_id,
      table.po_id,
    ),
  ],
);

export const inventoryBatchesRelations = relations(
  inventoryBatches,
  ({ one }) => ({
    product: one(products, {
      fields: [inventoryBatches.product_id],
      references: [products.id],
    }),
    purchaseOrder: one(purchaseOrders, {
      fields: [inventoryBatches.po_id],
      references: [purchaseOrders.id],
    }),
  }),
);
