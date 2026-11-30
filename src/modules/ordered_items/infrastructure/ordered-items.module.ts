import { Module } from '@nestjs/common';
import { ORDERED_ITEMS_REPOSITORY_PORT } from '../domain/port/ordered-items.repository.port';
import { OrderedItemsService } from '../application/ordered-items.service';
import { DrizzleOrderedItemsRepository } from './drizzle.ordered-items.repository';
import { OrderedItemsController } from './http/ordered-items.controller';

@Module({
  controllers: [OrderedItemsController],
  providers: [
    OrderedItemsService,
    {
      provide: ORDERED_ITEMS_REPOSITORY_PORT,
      useClass: DrizzleOrderedItemsRepository,
    },
  ],
  exports: [OrderedItemsService],
})
export class OrderedItemsModule {}
