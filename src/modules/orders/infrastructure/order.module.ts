import { Module } from '@nestjs/common';
import { ORDER_REPOSITORY_PORT } from '../domain/port/order.repository.port';
import { OrderService } from '../application/order.service';
import { DrizzleOrderRepository } from './drizzle.order.repository';
import { OrderController } from './http/order.controller';

@Module({
  controllers: [OrderController],
  providers: [
    OrderService,
    { provide: ORDER_REPOSITORY_PORT, useClass: DrizzleOrderRepository },
  ],
  exports: [OrderService],
})
export class OrderModule {}
