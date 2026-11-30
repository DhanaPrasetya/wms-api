import { pgTable, uuid, integer, unique, check } from 'drizzle-orm/pg-core';
import { sql, relations } from 'drizzle-orm';
import { purchaseOrders } from './purchase_orders';
import { products } from './products';
import { uomMetrics } from './uom_metrics';

export const purchaseOrderItems = pgTable(
  'purchase_order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    po_id: uuid('po_id')
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: 'cascade' }),
    product_id: uuid('product_id')
      .notNull()
      .references(() => products.id),
    uom_id: uuid('uom_id')
      .notNull()
      .references(() => uomMetrics.id),
    expected_quantity: integer('expected_quantity').notNull(),
    received_quantity: integer('received_quantity'),
  },
  (table) => [
    unique('purchase_order_items_po_id_product_id_uom_id_unique').on(
      table.po_id,
      table.product_id,
      table.uom_id,
    ),
  ],
);

export const purchaseOrderItemsRelations = relations(
  purchaseOrderItems,
  ({ one }) => ({
    purchaseOrder: one(purchaseOrders, {
      fields: [purchaseOrderItems.po_id],
      references: [purchaseOrders.id],
    }),
    product: one(products, {
      fields: [purchaseOrderItems.product_id],
      references: [products.id],
    }),
    uomMetric: one(uomMetrics, {
      fields: [purchaseOrderItems.uom_id],
      references: [uomMetrics.id],
    }),
  }),
);
