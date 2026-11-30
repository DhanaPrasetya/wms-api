import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  OrderData,
  OrderRepositoryInterface,
} from '../domain/port/order.repository.port';

@Injectable()
export class DrizzleOrderRepository implements OrderRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<OrderData[]> {
    throw new Error('Not implemented');
  }
}
