import { Module } from '@nestjs/common';
import { PURCHASE_ORDER_ITEMS_REPOSITORY_PORT } from '../domain/port/purchase-order-items.repository.port';
import PurchaseOrderItemsService from '../application/purchase-order-items.service';
import { DrizzlePurchaseOrderItemsRepository } from './drizzle.purchase-order-items.repository';
import { PurchaseOrderItemsController } from './http/purchase-order-items.controller';

@Module({
  controllers: [PurchaseOrderItemsController],
  providers: [
    PurchaseOrderItemsService,
    {
      provide: PURCHASE_ORDER_ITEMS_REPOSITORY_PORT,
      useClass: DrizzlePurchaseOrderItemsRepository,
    },
  ],
  exports: [PurchaseOrderItemsService],
})
export class PurchaseOrderItemsModule {}
