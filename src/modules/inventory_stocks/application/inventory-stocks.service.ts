import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import type { InventoryStocksRepositoryInterface } from '../domain/port/inventory-stocks.repository.port';

@Injectable()
export class InventoryStocksService {
  constructor(
    @Inject(INVENTORY_STOCKS_REPOSITORY_PORT)
    private readonly repository: InventoryStocksRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
