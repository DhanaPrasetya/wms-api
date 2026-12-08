import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const INVENTORY_BATCHES_REPOSITORY_PORT: unique symbol = Symbol(
  'INVENTORY_BATCHES_REPOSITORY_PORT',
);

export type InventoryBatchData = {
  id: string;
  product_id: string;
  po_id: string;
  exp_date: string | null;
  created_at: Date;
  updated_at: Date | null;
};

export type BatchInsertParams = {
  product_id: string;
  po_id: string;
  exp_date: string;
}[];

export interface InventoryBatchesRepositoryInterface {
  index(): Promise<InventoryBatchData[]>;
  batchInsert(
    params: BatchInsertParams,
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]>;
}
