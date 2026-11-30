import { Inject, Injectable } from '@nestjs/common';
import { ORDERED_ITEMS_REPOSITORY_PORT } from '../domain/port/ordered-items.repository.port';
import type { OrderedItemsRepositoryInterface } from '../domain/port/ordered-items.repository.port';

@Injectable()
export class OrderedItemsService {
  constructor(
    @Inject(ORDERED_ITEMS_REPOSITORY_PORT)
    private readonly repository: OrderedItemsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
