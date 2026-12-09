import { relations, sql } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
  boolean,
} from 'drizzle-orm/pg-core';
import { inventoryStocks } from './inventory_stocks';
import { stockMovements } from './stock_movements';

export const warehouseLocations = pgTable(
  'warehouse_locations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    location_code: varchar('location_code', { length: 50 }).notNull().unique(),
    zone: varchar('zone', { length: 50 }).notNull(),
    is_po_dock_location: boolean('is_po_dock_location')
      .notNull()
      .default(false),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }),
    deleted_at: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('location_code_lowercase_trgm').using(
      'gin',
      sql`LOWER(${table.location_code}) gin_trgm_ops`,
    ),
  ],
);

export const warehouseLocationsRelations = relations(
  warehouseLocations,
  ({ many }) => ({
    inventoryStocks: many(inventoryStocks),
    outgoingStockMovements: many(stockMovements, {
      relationName: 'stockMovementFromLocation',
    }),
    incomingStockMovements: many(stockMovements, {
      relationName: 'stockMovementToLocation',
    }),
  }),
);
