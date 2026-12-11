import { Module } from '@nestjs/common';
import { INVOICE_REPOSITORY_PORT } from '../domain/port/invoice.repository.port';
import { InvoiceService } from '../application/invoice.service';
import { DrizzleInvoiceRepository } from './drizzle.invoice.repository';
import { InvoiceController } from './http/invoice.controller';
import { ActivityLogsModule } from '../../activity_logs/infrastructure/activity-logs.module';

@Module({
  controllers: [InvoiceController],
  providers: [
    InvoiceService,
    { provide: INVOICE_REPOSITORY_PORT, useClass: DrizzleInvoiceRepository },
  ],
  exports: [InvoiceService],
  imports: [ActivityLogsModule],
})
export class InvoiceModule {}
