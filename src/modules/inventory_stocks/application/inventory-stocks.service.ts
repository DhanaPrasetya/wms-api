import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import type {
  InventoryStockInsertParams,
  InventoryStocksRepositoryInterface,
  InventoryStockIncrementParams,
} from '../domain/port/inventory-stocks.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class InventoryStocksService {
  constructor(
    @Inject(INVENTORY_STOCKS_REPOSITORY_PORT)
    private readonly repository: InventoryStocksRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  batchInsert(data: InventoryStockInsertParams[], tx?: DatabaseTransaction) {
    return this.repository.batchInsert(data, tx);
  }

  batchIncrementInventoryStockQuantity(
    data: InventoryStockIncrementParams[],
    tx?: DatabaseTransaction,
  ) {
    return this.repository.batchIncrementInventoryStockQuantity(data, tx);
  }
}
