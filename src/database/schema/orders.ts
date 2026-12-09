import { sql, relations } from 'drizzle-orm';
import { pgTable, uuid, varchar, timestamp, index } from 'drizzle-orm/pg-core';
import { orderedItems } from './ordered_items';
import { invoices } from './invoices';

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    order_number: varchar('order_number', { length: 100 }).notNull().unique(),
    status: varchar('status', { length: 30 }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    deleted_at: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_pending_orders')
      .on(table.created_at)
      .where(sql`${table.status} = 'PENDING'`),
  ],
);

export const ordersRelations = relations(orders, ({ many }) => ({
  invoices: many(invoices),
  orderedItems: many(orderedItems),
}));
