import { Module } from '@nestjs/common';
import ApprovalController from './http/approval.controller';
import ApprovalService from '../application/approval.service';
import DrizzleApprovalRepository from './drizzle.approval.repository';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import { ProcessApprovalModule } from './process.approval.module';

@Module({
  controllers: [ApprovalController],
  providers: [
    ApprovalService,
    {
      provide: APPROVAL_REPOSITORY_PORT,
      useClass: DrizzleApprovalRepository,
    },
  ],
  imports: [ProcessApprovalModule],
  exports: [ApprovalService],
})
export class ApprovalModule {}
