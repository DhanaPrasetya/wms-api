import { Module } from '@nestjs/common';
import { WAREHOUSE_LOCATIONS_REPOSITORY_PORT } from '../domain/port/warehouse-locations.repository.port';
import { WarehouseLocationsService } from '../application/warehouse-locations.service';
import { DrizzleWarehouseLocationsRepository } from './drizzle.warehouse-locations.repository';
import { WarehouseLocationsController } from './http/warehouse-locations.controller';
import { ApprovalModule } from '../../approvals/infrastructure/approval.module';

@Module({
  controllers: [WarehouseLocationsController],
  providers: [
    WarehouseLocationsService,
    {
      provide: WAREHOUSE_LOCATIONS_REPOSITORY_PORT,
      useClass: DrizzleWarehouseLocationsRepository,
    },
  ],
  exports: [WarehouseLocationsService],
  imports: [ApprovalModule],
})
export class WarehouseLocationsModule {}
