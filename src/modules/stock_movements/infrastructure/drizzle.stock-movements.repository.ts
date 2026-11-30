import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  StockMovementData,
  StockMovementsRepositoryInterface,
} from '../domain/port/stock-movements.repository.port';

@Injectable()
export class DrizzleStockMovementsRepository implements StockMovementsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<StockMovementData[]> {
    throw new Error('Not implemented');
  }
}
