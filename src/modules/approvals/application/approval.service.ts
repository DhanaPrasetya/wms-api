import { Injectable, Inject } from '@nestjs/common';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import type {
  ApprovalData,
  ApprovalRepositoryInterface,
} from '../domain/port/approval.repository.port';
import type { IndexParams } from '../domain/port/approval.repository.port';
import { ApprovalStatusEnum } from '../../../enums/approvals';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export default class ApprovalService {
  constructor(
    @Inject(APPROVAL_REPOSITORY_PORT)
    private readonly approvalRepository: ApprovalRepositoryInterface,
  ) {}

  public async index(params: IndexParams): Promise<ApprovalData[]> {
    return await this.approvalRepository.index(params);
  }

  public async createApprovalRequest({
    requestedByUserId,
    reviewerRole,
    approvalType,
    title,
    data,
    tx,
  }: {
    requestedByUserId: string;
    approvalType: string;
    title: string;
    reviewerRole: string;
    data: object;
    tx?: DatabaseTransaction;
  }): Promise<void> {
    await this.approvalRepository.createApprovalRequest({
      requestedByUserId,
      reviewerRole,
      approvalType,
      title,
      data,
      status: ApprovalStatusEnum.PENDING, // Set the initial status to PENDING when creating a new approval request
      tx,
    });
  }
}
