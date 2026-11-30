import { Inject, Injectable } from '@nestjs/common';
import { STOCK_MOVEMENTS_REPOSITORY_PORT } from '../domain/port/stock-movements.repository.port';
import type { StockMovementsRepositoryInterface } from '../domain/port/stock-movements.repository.port';

@Injectable()
export class StockMovementsService {
  constructor(
    @Inject(STOCK_MOVEMENTS_REPOSITORY_PORT)
    private readonly repository: StockMovementsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
