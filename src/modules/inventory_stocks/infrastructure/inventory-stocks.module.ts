import { Module } from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import { InventoryStocksService } from '../application/inventory-stocks.service';
import { DrizzleInventoryStocksRepository } from './drizzle.inventory-stocks.repository';
import { InventoryStocksController } from './http/inventory-stocks.controller';
import { StockMovementsModule } from '../../stock_movements/infrastructure/stock-movements.module';

@Module({
  controllers: [InventoryStocksController],
  providers: [
    InventoryStocksService,
    {
      provide: INVENTORY_STOCKS_REPOSITORY_PORT,
      useClass: DrizzleInventoryStocksRepository,
    },
  ],
  exports: [InventoryStocksService],
  imports: [StockMovementsModule],
})
export class InventoryStocksModule {}
