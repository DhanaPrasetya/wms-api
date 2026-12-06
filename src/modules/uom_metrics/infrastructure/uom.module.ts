import { Module } from '@nestjs/common';
import UomService from '../application/uom.service';
import DrizzleUomRepository from './drizzle.uom.repository';
import { UOM_REPOSITORY_PORT } from '../domain/port/uom.repository.port';
import { ApprovalModule } from '../../approvals/infrastructure/approval.module';
import UomController from './http/uom.controller';

@Module({
  providers: [
    UomService,
    {
      provide: UOM_REPOSITORY_PORT,
      useClass: DrizzleUomRepository,
    },
  ],
  controllers: [UomController],
  imports: [ApprovalModule],
  exports: [UomService],
})
export class UomModule {}
