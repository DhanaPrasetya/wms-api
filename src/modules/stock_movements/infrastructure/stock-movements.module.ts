import { Module } from '@nestjs/common';
import { STOCK_MOVEMENTS_REPOSITORY_PORT } from '../domain/port/stock-movements.repository.port';
import { StockMovementsService } from '../application/stock-movements.service';
import { DrizzleStockMovementsRepository } from './drizzle.stock-movements.repository';
import { StockMovementsController } from './http/stock-movements.controller';

@Module({
  controllers: [StockMovementsController],
  providers: [
    StockMovementsService,
    {
      provide: STOCK_MOVEMENTS_REPOSITORY_PORT,
      useClass: DrizzleStockMovementsRepository,
    },
  ],
  exports: [StockMovementsService],
})
export class StockMovementsModule {}
