import { Module } from '@nestjs/common';
import { ORDER_REPOSITORY_PORT } from '../domain/port/order.repository.port';
import { OrderService } from '../application/order.service';
import { DrizzleOrderRepository } from './drizzle.order.repository';
import { OrderController } from './http/order.controller';
import { ApprovalModule } from '../../approvals/infrastructure/approval.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';
import { InvoiceModule } from '../../invoices/infrastructure/invoice.module';
import { InventoryStocksModule } from '../../inventory_stocks/infrastructure/inventory-stocks.module';

@Module({
  controllers: [OrderController],
  providers: [
    OrderService,
    { provide: ORDER_REPOSITORY_PORT, useClass: DrizzleOrderRepository },
  ],
  imports: [ApprovalModule, UomModule, InvoiceModule, InventoryStocksModule],
  exports: [OrderService],
})
export class OrderModule {}
