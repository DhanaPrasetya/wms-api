import { Injectable, Inject } from '@nestjs/common';
import { ORDER_ITEM_ALLOCATION_REPOSITORY_PORT } from '../domain/port/order-item-allocation.repository.port';
import type {
  OrderItemAllocationInsertData,
  OrderItemAllocationRepositoryInterface,
} from '../domain/port/order-item-allocation.repository.port';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export default class OrderItemAllocationService {
  constructor(
    @Inject(ORDER_ITEM_ALLOCATION_REPOSITORY_PORT)
    private readonly templateRepository: OrderItemAllocationRepositoryInterface,
  ) {}

  public async index() {
    return await this.templateRepository.index();
  }

  public async batchInsert(
    data: OrderItemAllocationInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    await this.templateRepository.batchInsert(data, tx);
  }
}
