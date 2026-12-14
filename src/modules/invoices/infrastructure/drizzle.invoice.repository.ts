import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InsertInvoiceData,
  InvoiceData,
  InvoiceDataWithOrderDetails,
  InvoiceRepositoryInterface,
  UpdateInvoicePaymentStatusAndMethodData,
} from '../domain/port/invoice.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { eq, and, isNull } from 'drizzle-orm';

interface InvoiceWithOrderRow {
  invoice: typeof schema.invoices.$inferSelect;
  order: {
    id: string;
    status: string;
  };
}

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
        payment_status: data.payment_status,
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

  public async updatePaymentStatusAndMethodById(
    data: UpdateInvoicePaymentStatusAndMethodData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const updated: { id: string }[] = await executor
      .update(schema.invoices)
      .set({
        payment_status: data.payment_status,
        payment_method: data.payment_method,
      })
      .where(eq(schema.invoices.id, data.id))
      .returning({ id: schema.invoices.id });

    if (updated.length === 0) {
      throw new NotFoundException(`Invoice with id ${data.id} not found.`);
    }
  }

  public async findById(
    id: string,
    tx?: DatabaseTransaction,
  ): Promise<InvoiceDataWithOrderDetails | null> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const rows: InvoiceWithOrderRow[] = await executor
      .select({
        invoice: schema.invoices,
        order: {
          id: schema.orders.id,
          status: schema.orders.status,
        },
      })
      .from(schema.invoices)
      .innerJoin(schema.orders, eq(schema.invoices.order_id, schema.orders.id))
      .where(and(eq(schema.invoices.id, id), isNull(schema.orders.deleted_at)))
      .limit(1);

    const row: InvoiceWithOrderRow | undefined = rows[0];

    if (!row) {
      return null;
    }

    return {
      ...row.invoice,
      order: {
        id: row.order.id,
        status: row.order.status,
      },
    };
  }

  public async markInvoiceAsRefundedById(
    id: string,
    refundProof: string,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const updated: { id: string }[] = await executor
      .update(schema.invoices)
      .set({
        is_refunded: true,
        refund_proof: refundProof,
      })
      .where(eq(schema.invoices.id, id))
      .returning({ id: schema.invoices.id });

    if (updated.length === 0) {
      throw new NotFoundException(`Invoice with id ${id} not found.`);
    }
  }
}
