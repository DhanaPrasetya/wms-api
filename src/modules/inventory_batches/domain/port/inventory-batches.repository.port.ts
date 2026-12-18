import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const INVENTORY_BATCHES_REPOSITORY_PORT: unique symbol = Symbol(
  'INVENTORY_BATCHES_REPOSITORY_PORT',
);

export interface BatchInsertParams {
  product_id: string;
  po_id: string;
  exp_date: string;
}

export interface InventoryBatchData extends BatchInsertParams {
  id: string;
  created_at: Date;
  updated_at: Date | null;
}

export interface BatchUpdateParams {
  id: string;
  product_id?: string;
  po_id?: string;
  exp_date?: string;
  updated_at: Date;
}

export interface InventoryBatchesRepositoryInterface {
  index(): Promise<InventoryBatchData[]>;
  batchInsert(
    params: BatchInsertParams[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]>;
  batchUpdate(
    params: BatchUpdateParams[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]>;
  batchFetchByPoIds(
    poIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]>;
}
