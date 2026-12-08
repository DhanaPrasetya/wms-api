import { Injectable, Inject } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema/index';

import {
  OrderItemAllocationInsertData,
  OrderItemAllocationRepositoryInterface,
} from '../domain/port/order-item-allocation.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export default class DrizzleOrderItemAllocationRepository implements OrderItemAllocationRepositoryInterface {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  public async index(): Promise<void> {
    // Implementation for indexing templates
  }

  public async batchInsert(
    data: OrderItemAllocationInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

    await executor.insert(schema.orderItemAllocations).values(data);
  }
}
