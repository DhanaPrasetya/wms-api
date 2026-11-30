import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  OrderedItemData,
  OrderedItemsRepositoryInterface,
} from '../domain/port/ordered-items.repository.port';

@Injectable()
export class DrizzleOrderedItemsRepository implements OrderedItemsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<OrderedItemData[]> {
    throw new Error('Not implemented');
  }
}
