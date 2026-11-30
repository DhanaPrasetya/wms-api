import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  WarehouseLocationData,
  WarehouseLocationsRepositoryInterface,
} from '../domain/port/warehouse-locations.repository.port';

@Injectable()
export class DrizzleWarehouseLocationsRepository implements WarehouseLocationsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<WarehouseLocationData[]> {
    throw new Error('Not implemented');
  }
}
