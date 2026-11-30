import { ApprovalStatusEnum } from '../../../enums/approvals';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import type { IndexParams } from '../domain/port/approval.repository.port';
import ApprovalService from './approval.service';

describe('ApprovalService', () => {
  const indexParams: IndexParams = {
    reviewerRole: 'Manager',
    page: 1,
    limit: 20,
  };

  it('delegates index queries to its repository', async () => {
    const approvals: { id: string }[] = [{ id: 'approval-1' }];
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue(approvals),
    };
    const service: ApprovalService = new ApprovalService(repository as never);

    await expect(service.index(indexParams)).resolves.toBe(approvals);
    expect(repository.index).toHaveBeenCalledWith(indexParams);
  });

  it('creates approval requests with PENDING status', async () => {
    const repository: { createApprovalRequest: TestMock } = {
      createApprovalRequest: createMock().mockResolvedValue(undefined),
    };
    const service: ApprovalService = new ApprovalService(repository as never);
    const tx: DatabaseTransaction = {} as DatabaseTransaction;
    const data: { amount: number } = { amount: 10 };

    await service.createApprovalRequest({
      requestedByUserId: 'user-1',
      reviewerRole: 'Manager',
      approvalType: 'PO_CREATION',
      title: 'Create PO',
      data,
      tx,
    });

    expect(repository.createApprovalRequest).toHaveBeenCalledWith({
      requestedByUserId: 'user-1',
      reviewerRole: 'Manager',
      approvalType: 'PO_CREATION',
      title: 'Create PO',
      data,
      status: ApprovalStatusEnum.PENDING,
      tx,
    });
  });
});
