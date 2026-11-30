import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_BATCHES_REPOSITORY_PORT } from '../domain/port/inventory-batches.repository.port';
import type { InventoryBatchesRepositoryInterface } from '../domain/port/inventory-batches.repository.port';

@Injectable()
export class InventoryBatchesService {
  constructor(
    @Inject(INVENTORY_BATCHES_REPOSITORY_PORT)
    private readonly repository: InventoryBatchesRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
