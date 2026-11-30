import type { inventoryBatches } from '../../../../database/schema/inventory_batches';

export const INVENTORY_BATCHES_REPOSITORY_PORT: unique symbol = Symbol(
  'INVENTORY_BATCHES_REPOSITORY_PORT',
);

export type InventoryBatchData = typeof inventoryBatches.$inferSelect;

export interface InventoryBatchesRepositoryInterface {
  index(): Promise<InventoryBatchData[]>;
}
