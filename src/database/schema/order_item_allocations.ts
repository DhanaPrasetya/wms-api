import { relations } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  timestamp,
  integer,
  unique,
  index,
} from 'drizzle-orm/pg-core';

import { orderedItems } from './ordered_items';
import { inventoryStocks } from './inventory_stocks';

export const orderItemAllocations = pgTable(
  'order_item_allocations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ordered_item_id: uuid('ordered_item_id')
      .notNull()
      .references(() => orderedItems.id),
    inventory_stock_id: uuid('inventory_stock_id')
      .notNull()
      .references(() => inventoryStocks.id),
    quantity: integer('quantity').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('idx_ordered_item_id').on(table.ordered_item_id),
    index('idx_inventory_stock_id').on(table.inventory_stock_id),
    unique('ordered_item_id_inventory_stock_id_unique').on(
      table.ordered_item_id,
      table.inventory_stock_id,
    ),
  ],
);

export const orderItemAllocationsRelations = relations(
  orderItemAllocations,
  ({ one }) => ({
    ordered_item: one(orderedItems, {
      fields: [orderItemAllocations.ordered_item_id],
      references: [orderedItems.id],
    }),
    inventory: one(inventoryStocks, {
      fields: [orderItemAllocations.inventory_stock_id],
      references: [inventoryStocks.id],
    }),
  }),
);
