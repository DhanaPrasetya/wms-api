import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const INVENTORY_STOCKS_REPOSITORY_PORT: unique symbol = Symbol(
  'INVENTORY_STOCKS_REPOSITORY_PORT',
);

export interface InventoryStockData {
  location_id: string;
  batch_id: string;
  quantity_on_hand: number;
  reserved_quantity: number;
  created_at: Date;
  updated_at: Date;
}

export interface InventoryStockInsertParams {
  location_id: string;
  batch_id: string;
  quantity_on_hand: number;
  reserved_quantity: number;
}

export interface InventoryStockIncrementParams {
  id: string;
  quantity_on_hand?: number;
  reserved_quantity?: number;
}

export interface InventoryStocksRepositoryInterface {
  index(): Promise<InventoryStockData[]>;
  batchInsert(
    data: InventoryStockInsertParams[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
  batchIncrementInventoryStockQuantity(
    data: InventoryStockIncrementParams[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
