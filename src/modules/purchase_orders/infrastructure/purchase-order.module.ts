import { Module } from '@nestjs/common';
import { PURCHASE_ORDER_REPOSITORY_PORT } from '../domain/port/purchase-order.repository.port';
import PurchaseOrderService from '../application/purchase-order.service';
import { DrizzlePurchaseOrderRepository } from './drizzle.purchase-order.repository';
import { PurchaseOrderController } from './http/purchase-order.controller';
import { ApprovalModule } from '../../approvals/infrastructure/approval.module';
import { PurchaseOrderItemsModule } from '../../purchase_order_items/infrastructure/purchase-order-items.module';
import { ProductModule } from '../../products/infrastructure/product.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';

@Module({
  controllers: [PurchaseOrderController],
  providers: [
    PurchaseOrderService,
    {
      provide: PURCHASE_ORDER_REPOSITORY_PORT,
      useClass: DrizzlePurchaseOrderRepository,
    },
  ],
  imports: [ApprovalModule, PurchaseOrderItemsModule, ProductModule, UomModule],
  exports: [PurchaseOrderService],
})
export class PurchaseOrderModule {}
