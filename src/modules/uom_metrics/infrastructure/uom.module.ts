import { Module } from '@nestjs/common';
import UomService from '../application/uom.service';
import DrizzleUomRepository from './drizzle.uom.repository';
import { UOM_REPOSITORY_PORT } from '../domain/port/uom.repository.port';

@Module({
  providers: [
    UomService,
    {
      provide: UOM_REPOSITORY_PORT,
      useClass: DrizzleUomRepository,
    },
  ],
  exports: [UomService],
})
export class UomModule {}
