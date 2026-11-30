import { Module } from '@nestjs/common';
import DrizzleApprovalRepository from './drizzle.approval.repository';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import ProcessingApprovalService from '../application/processing.approval.service';
import { ProductModule } from '../../products/infrastructure/product.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';
import ProcessingApprovalController from './http/processing.approval.controller';
import { PurchaseOrderModule } from '../../purchase_orders/infrastructure/purchase-order.module';
import { PurchaseOrderItemsModule } from '../../purchase_order_items/infrastructure/purchase-order-items.module';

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
  ],
  exports: [ProcessingApprovalService],
})
export class ProcessingApprovalModule {}
