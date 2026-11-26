import { Module } from '@nestjs/common';
import DrizzleApprovalRepository from './drizzle.approval.repository';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import ProcessApprovalService from '../application/process.approval.service';
import { ProductModule } from '../../products/infrastructure/product.module';
import { UomModule } from '../../uom_metrics/infrastructure/uom.module';

@Module({
  providers: [
    ProcessApprovalService,
    {
      provide: APPROVAL_REPOSITORY_PORT,
      useClass: DrizzleApprovalRepository,
    },
  ],
  imports: [ProductModule, UomModule],
  exports: [ProcessApprovalService],
})
export class ProcessApprovalModule {}
