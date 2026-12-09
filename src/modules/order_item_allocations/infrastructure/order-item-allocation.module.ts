import { Module } from '@nestjs/common';
import OrderItemAllocationController from './http/order-item-allocation.controller';
import OrderItemAllocationService from '../application/order-item-allocation.service';
import DrizzleOrderItemAllocationRepository from './drizzle.order-item-allocation.repository';
import { ORDER_ITEM_ALLOCATION_REPOSITORY_PORT } from '../domain/port/order-item-allocation.repository.port';

@Module({
  imports: [],
  controllers: [OrderItemAllocationController],
  providers: [
    OrderItemAllocationService,
    {
      provide: ORDER_ITEM_ALLOCATION_REPOSITORY_PORT, // Token
      useClass: DrizzleOrderItemAllocationRepository, // Concrete Drizzle implementation
    },
  ],
  exports: [OrderItemAllocationService],
})
export class OrderItemAllocationModule {}
