import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InsertInvoiceData,
  InvoiceData,
  InvoiceRepositoryInterface,
} from '../domain/port/invoice.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { InvoiceStatusEnum } from '../../../enums/invoices';
import { eq } from 'drizzle-orm';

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
        is_refunded: data.is_refunded,
        refund_proof: data.refund_proof,
        deadline: data.deadline,
        order_date: data.order_date,
      });
    } catch (error: unknown) {
      console.error('Error inserting invoice:', error);
      throw error;
    }
  }

  public async updateStatusByOrderId(
    orderId: string,
    status: InvoiceStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const updated: { id: string }[] = await executor
      .update(schema.invoices)
      .set({
        status: status as typeof schema.invoices.$inferInsert.status,
      })
      .where(eq(schema.invoices.order_id, orderId))
      .returning({ id: schema.invoices.id });

    if (updated.length === 0) {
      throw new NotFoundException(
        `Invoice with order ID ${orderId} not found.`,
      );
    }
  }
}
