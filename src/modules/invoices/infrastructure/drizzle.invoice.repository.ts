import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InsertInvoiceData,
  InvoiceData,
  InvoiceRepositoryInterface,
} from '../domain/port/invoice.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class DrizzleInvoiceRepository implements InvoiceRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InvoiceData[]> {
    throw new Error('Not implemented');
  }

  public async insert(
    data: InsertInvoiceData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

      await executor.insert(schema.invoices).values({
        order_id: data.order_id,
        recipient: data.recipient,
        total_amount: data.total_amount,
        status: data.status,
        payment_method: data.payment_method,
        payment_proof: data.payment_proof,
        deadline: data.deadline,
        order_date: data.order_date,
      });
    } catch (error: unknown) {
      console.error('Error inserting invoice:', error);
      throw error;
    }
  }
}
