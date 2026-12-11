import { Inject, Injectable } from '@nestjs/common';
import { STOCK_MOVEMENTS_REPOSITORY_PORT } from '../domain/port/stock-movements.repository.port';
import type {
  StockMovementInsertData,
  StockMovementsRepositoryInterface,
} from '../domain/port/stock-movements.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class StockMovementsService {
  constructor(
    @Inject(STOCK_MOVEMENTS_REPOSITORY_PORT)
    private readonly repository: StockMovementsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  batchInsert(data: StockMovementInsertData[], tx?: DatabaseTransaction) {
    return this.repository.batchInsert(data, tx);
  }
}
