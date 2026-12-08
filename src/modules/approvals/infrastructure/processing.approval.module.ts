import { Module } from '@nestjs/common';
import DrizzleApprovalRepository from './drizzle.approval.repository';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import ProcessingApprovalService from '../application/processing.approval.service';
import { ProductModule } from '../../products/infrastructure/product.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';
import ProcessingApprovalController from './http/processing.approval.controller';
import { PurchaseOrderModule } from '../../purchase_orders/infrastructure/purchase-order.module';
import { PurchaseOrderItemsModule } from '../../purchase_order_items/infrastructure/purchase-order-items.module';
import { WarehouseLocationsModule } from '../../warehouse_locations/infrastructure/warehouse-locations.module';
import { OrderModule } from '../../orders/infrastructure/order.module';
import { OrderedItemsModule } from '../../ordered_items/infrastructure/ordered-items.module';
import { InventoryStocksModule } from '../../inventory_stocks/infrastructure/inventory-stocks.module';
import { InvoiceModule } from '../../invoices/infrastructure/invoice.module';
import { OrderItemAllocationModule } from '../../order_item_allocations/infrastructure/order-item-allocation.module';

@Module({
  controllers: [ProcessingApprovalController],
  providers: [
    ProcessingApprovalService,
    {
      provide: APPROVAL_REPOSITORY_PORT,
      useClass: DrizzleApprovalRepository,
    },
  ],
  imports: [
    ProductModule,
    UomModule,
    PurchaseOrderModule,
    PurchaseOrderItemsModule,
    WarehouseLocationsModule,
    OrderModule,
    OrderedItemsModule,
    InventoryStocksModule,
    InvoiceModule,
    OrderItemAllocationModule,
  ],
  exports: [ProcessingApprovalService],
})
export class ProcessingApprovalModule {}
