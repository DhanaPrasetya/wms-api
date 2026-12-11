import { relations, sql } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
  numeric,
  date,
  boolean,
} from 'drizzle-orm/pg-core';
import { orders } from './orders';

export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    order_id: uuid('order_id')
      .references(() => orders.id)
      .notNull(),
    recipient: varchar('recipient', { length: 255 }).notNull(),
    total_amount: numeric('total_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    payment_status: varchar('payment_status', { length: 30 }).notNull(),
    payment_method: varchar('payment_method', { length: 30 }).notNull(),
    payment_proof: varchar('payment_proof', { length: 255 }),
    deadline: date('deadline').notNull(),
    order_date: date('order_date').notNull(),
    is_refunded: boolean('is_refunded').notNull(),
    refund_proof: varchar('refund_proof', { length: 255 }),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_order_id').on(table.order_id),
    index('recipient_lowercase_trgm').using(
      'gin',
      sql`LOWER(${table.recipient}) gin_trgm_ops`,
    ),
  ],
);

export const invoicesRelations = relations(invoices, ({ one }) => ({
  order: one(orders, {
    fields: [invoices.order_id],
    references: [orders.id],
  }),
}));
