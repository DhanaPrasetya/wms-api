import { Inject, Injectable } from '@nestjs/common';
import { ORDERED_ITEMS_REPOSITORY_PORT } from '../domain/port/ordered-items.repository.port';
import type {
  InsertOrderedItemData,
  OrderedItemsRepositoryInterface,
} from '../domain/port/ordered-items.repository.port';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class OrderedItemsService {
  constructor(
    @Inject(ORDERED_ITEMS_REPOSITORY_PORT)
    private readonly repository: OrderedItemsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  public async batchInsert(
    param: InsertOrderedItemData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    await this.repository.batchInsert(param, tx);
  }
}
