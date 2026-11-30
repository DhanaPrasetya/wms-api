import { Inject, Injectable } from '@nestjs/common';
import { INVOICE_REPOSITORY_PORT } from '../domain/port/invoice.repository.port';
import type { InvoiceRepositoryInterface } from '../domain/port/invoice.repository.port';

@Injectable()
export class InvoiceService {
  constructor(
    @Inject(INVOICE_REPOSITORY_PORT)
    private readonly repository: InvoiceRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
