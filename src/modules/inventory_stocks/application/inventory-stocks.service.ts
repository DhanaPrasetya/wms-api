import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import type {
  InventoryStockInsertParams,
  InventoryStocksRepositoryInterface,
  InventoryStockUpdateParams,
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

  batchUpdateInventoryStockQuantity(
    data: InventoryStockUpdateParams[],
    tx?: DatabaseTransaction,
  ) {
    return this.repository.batchUpdateInventoryStockQuantity(data, tx);
  }
}
