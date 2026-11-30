import { Module } from '@nestjs/common';
import DrizzleApprovalRepository from './drizzle.approval.repository';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import ProcessingApprovalService from '../application/processing.approval.service';
import { ProductModule } from '../../products/infrastructure/product.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';
import ProcessingApprovalController from './http/processing.approval.controller';

@Module({
  controllers: [ProcessingApprovalController],
  providers: [
    ProcessingApprovalService,
    {
      provide: APPROVAL_REPOSITORY_PORT,
      useClass: DrizzleApprovalRepository,
    },
  ],
  imports: [ProductModule, UomModule],
  exports: [ProcessingApprovalService],
})
export class ProcessingApprovalModule {}
