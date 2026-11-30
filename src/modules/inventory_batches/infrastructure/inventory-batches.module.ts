import { Module } from '@nestjs/common';
import { INVENTORY_BATCHES_REPOSITORY_PORT } from '../domain/port/inventory-batches.repository.port';
import { InventoryBatchesService } from '../application/inventory-batches.service';
import { DrizzleInventoryBatchesRepository } from './drizzle.inventory-batches.repository';
import { InventoryBatchesController } from './http/inventory-batches.controller';

@Module({
  controllers: [InventoryBatchesController],
  providers: [
    InventoryBatchesService,
    {
      provide: INVENTORY_BATCHES_REPOSITORY_PORT,
      useClass: DrizzleInventoryBatchesRepository,
    },
  ],
  exports: [InventoryBatchesService],
})
export class InventoryBatchesModule {}
