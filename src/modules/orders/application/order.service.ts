import { Inject, Injectable } from '@nestjs/common';
import { ORDER_REPOSITORY_PORT } from '../domain/port/order.repository.port';
import type { OrderRepositoryInterface } from '../domain/port/order.repository.port';

@Injectable()
export class OrderService {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly repository: OrderRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
