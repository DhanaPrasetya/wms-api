import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  OrderData,
  OrderRepositoryInterface,
} from '../domain/port/order.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { OrderStatusEnum } from '../../../enums/orderStatus';

@Injectable()
export class DrizzleOrderRepository implements OrderRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<OrderData[]> {
    throw new Error('Not implemented');
  }

  async insert(
    status: OrderStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<OrderData> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

    const [data]: OrderData[] = await executor
      .insert(schema.orders)
      .values({ status })
      .returning();

    return data;
  }
}
