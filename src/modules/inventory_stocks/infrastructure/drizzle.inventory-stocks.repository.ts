import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InventoryStockData,
  InventoryStocksRepositoryInterface,
} from '../domain/port/inventory-stocks.repository.port';

@Injectable()
export class DrizzleInventoryStocksRepository implements InventoryStocksRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InventoryStockData[]> {
    throw new Error('Not implemented');
  }
}
