import { Module } from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import { InventoryStocksService } from '../application/inventory-stocks.service';
import { DrizzleInventoryStocksRepository } from './drizzle.inventory-stocks.repository';
import { InventoryStocksController } from './http/inventory-stocks.controller';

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
})
export class InventoryStocksModule {}
