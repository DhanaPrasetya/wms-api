import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InventoryBatchData,
  InventoryBatchesRepositoryInterface,
} from '../domain/port/inventory-batches.repository.port';

@Injectable()
export class DrizzleInventoryBatchesRepository implements InventoryBatchesRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InventoryBatchData[]> {
    throw new Error('Not implemented');
  }
}
