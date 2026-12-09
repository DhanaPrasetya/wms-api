import { Inject, Injectable } from '@nestjs/common';
import { INVOICE_REPOSITORY_PORT } from '../domain/port/invoice.repository.port';
import type {
  InsertInvoiceData,
  InvoiceRepositoryInterface,
} from '../domain/port/invoice.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { InvoiceStatusEnum } from '../../../enums/invoices';

@Injectable()
export class InvoiceService {
  constructor(
    @Inject(INVOICE_REPOSITORY_PORT)
    private readonly repository: InvoiceRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  public async createInvoice(
    data: InsertInvoiceData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    return this.repository.insert(data, tx);
  }

  public async updateInvoiceStatusByOrderId(
    orderId: string,
    status: InvoiceStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    return this.repository.updateStatusByOrderId(orderId, status, tx);
  }
}
