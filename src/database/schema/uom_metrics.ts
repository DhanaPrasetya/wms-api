import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  integer,
  boolean,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import { products } from './products';
import { purchaseOrderItems } from './purchase_order_items';

export const uomMetrics = pgTable(
  'uom_metrics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    product_id: uuid('product_id')
      .references(() => products.id, {
        onDelete: 'restrict',
      })
      .notNull(),
    barcode: varchar('barcode', { length: 14 }).notNull().unique(),
    barcode_type: varchar('barcode_type', { length: 10 }).notNull(),
    uom_name: varchar('uom_name', { length: 50 }).notNull(),
    photo: varchar('photo', { length: 255 }),
    multiplier: integer('multiplier').notNull().default(1),
    metric_name: varchar('metric_name', { length: 50 }).notNull(),
    selling_price: integer('selling_price'),
    is_base_uom: boolean('is_base_uom').default(false).notNull(),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }),
    deleted_at: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_product_id').on(table.product_id), // Index for faster queries on product_id
    uniqueIndex('unique_base_uom_per_product') // Unique constraint to ensure only one base UOM per product
      .on(table.product_id)
      .where(sql`${table.is_base_uom} = true`),
  ],
);

export const uomMetricsRelations = relations(uomMetrics, ({ one, many }) => ({
  product: one(products, {
    fields: [uomMetrics.product_id],
    references: [products.id],
  }),
  purchaseOrderItems: many(purchaseOrderItems),
}));
