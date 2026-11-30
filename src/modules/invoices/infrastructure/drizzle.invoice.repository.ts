import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InvoiceData,
  InvoiceRepositoryInterface,
} from '../domain/port/invoice.repository.port';

@Injectable()
export class DrizzleInvoiceRepository implements InvoiceRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InvoiceData[]> {
    throw new Error('Not implemented');
  }
}
