import type { inventoryStock } from '../../../../database/schema/inventory_stocks';

export const INVENTORY_STOCKS_REPOSITORY_PORT: unique symbol = Symbol(
  'INVENTORY_STOCKS_REPOSITORY_PORT',
);

export type InventoryStockData = typeof inventoryStock.$inferSelect;

export interface InventoryStocksRepositoryInterface {
  index(): Promise<InventoryStockData[]>;
}
