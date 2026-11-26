import { Injectable, Inject } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema/index';

import {
  UomInsertData,
  UomRepositoryInterface,
} from '../domain/port/uom.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export default class DrizzleUomRepository implements UomRepositoryInterface {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  public async batchInsert(
    uoms: UomInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    await executor.insert(schema.uomMetrics).values(uoms); // batch insert the UOM metrics into the database
  }
}
