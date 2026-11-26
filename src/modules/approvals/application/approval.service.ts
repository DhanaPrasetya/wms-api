import { Injectable, Inject } from '@nestjs/common';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import type {
  ApprovalData,
  ApprovalRepositoryInterface,
} from '../domain/port/approval.repository.port';
import type { IndexParams } from '../domain/port/approval.repository.port';
import { ApprovalStatusEnum } from '../../../enums/approvals';
import ProcessApprovalService from './process.approval.service';

@Injectable()
export default class ApprovalService {
  constructor(
    @Inject(APPROVAL_REPOSITORY_PORT)
    private readonly approvalRepository: ApprovalRepositoryInterface,
    private readonly processApprovalService: ProcessApprovalService,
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
  }: {
    requestedByUserId: string;
    approvalType: string;
    title: string;
    reviewerRole: string;
    data: object;
  }): Promise<void> {
    await this.approvalRepository.createApprovalRequest({
      requestedByUserId,
      reviewerRole,
      approvalType,
      title,
      data,
      status: ApprovalStatusEnum.PENDING, // Set the initial status to PENDING when creating a new approval request
    });
  }

  public async changeApprovalStatus({
    id,
    status,
    reviewedById,
    reviewerRole,
  }: {
    id: string;
    status: ApprovalStatusEnum;
    reviewedById: string;
    reviewerRole: string;
  }): Promise<void> {
    await this.processApprovalService.changeApprovalStatus({
      id,
      status,
      reviewedById,
      reviewerRole,
    });
  }

  public async processPassedApprovalRequest(): Promise<void> {}
}
