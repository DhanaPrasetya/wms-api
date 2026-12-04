import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import type {
  ApprovalData,
  ApprovalRepositoryInterface,
} from '../domain/port/approval.repository.port';
import type { IndexParams } from '../domain/port/approval.repository.port';
import { ApprovalStatusEnum } from '../../../enums/approvals';
import {
  database,
  type DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

@Injectable()
export default class ApprovalService {
  constructor(
    @Inject(APPROVAL_REPOSITORY_PORT)
    private readonly approvalRepository: ApprovalRepositoryInterface,
    @Inject(DATABASE)
    private readonly db: typeof database,
    private readonly activityLogsService: ActivityLogsService,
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

    await this.activityLogsService.createLog({
      userId: requestedByUserId,
      operation: ActivityLogsOperationEnum.CREATE,
      aiAgent: false,
      description: `User created an approval request with approval type ${approvalType} and title '${title}'`,
      tx,
    });
  }

  public async deleteSelfPendingApprovalRequest(
    id: string,
    requestedByUserId: string,
    aiAgent: boolean,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const deletedApproval: ApprovalData | null =
          await this.approvalRepository.deleteApprovalRequest(
            id,
            requestedByUserId,
            tx,
          );

        if (!deletedApproval) {
          throw new NotFoundException(`Approval request not found.`);
        }

        if (deletedApproval.status !== ApprovalStatusEnum.PENDING) {
          throw new BadRequestException(
            `Cannot delete approval request with status ${deletedApproval.status}. Only 'PENDING' requests can be deleted.`,
          );
        }

        await this.activityLogsService.createLog({
          userId: requestedByUserId,
          operation: ActivityLogsOperationEnum.DELETE,
          aiAgent: aiAgent,
          description: `User deleted their own pending approval request with ID ${id}`,
          tx,
        });
      },
      {
        isolationLevel: 'read committed',
      },
    );
  }
}
