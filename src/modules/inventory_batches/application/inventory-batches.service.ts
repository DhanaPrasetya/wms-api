import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_BATCHES_REPOSITORY_PORT } from '../domain/port/inventory-batches.repository.port';
import type {
  BatchInsertParams,
  InventoryBatchesRepositoryInterface,
} from '../domain/port/inventory-batches.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class InventoryBatchesService {
  constructor(
    @Inject(INVENTORY_BATCHES_REPOSITORY_PORT)
    private readonly repository: InventoryBatchesRepositoryInterface,
  ) {}

  public async batchInsert(
    params: BatchInsertParams,
    tx?: DatabaseTransaction,
  ) {
    return this.repository.batchInsert(params, tx);
  }

  index() {
    return this.repository.index();
  }
}
