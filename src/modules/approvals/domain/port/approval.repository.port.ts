import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const APPROVAL_REPOSITORY_PORT: unique symbol = Symbol(
  'APPROVAL_REPOSITORY_PORT',
);

export type ApprovalData = {
  id: string;
  requested_by: string;
  reviewer_role: string;
  approval_type: string;
  title: string;
  payload: object;
  status: string;
  reviewed_by: string | null;
  rejection_reason: string | null;
  reviewed_at: Date | null;
  created_at: Date;
};

export type IndexParams = {
  reviewerRole: string;
  page: number;
  limit: number;
  order_by?: string;
  requestedById?: string;
  status?: string;
  type?: string;
};

export type RequestApprovalParams = {
  requestedById: string;
  reviewerRole: string;
  approvalType: string;
  title: string;
  payload: object;
  description?: string;
};

export interface ApprovalRepositoryInterface {
  index(indexParams: IndexParams): Promise<ApprovalData[]>;
  findByIdAndReviewerRole(
    id: string,
    reviewerRole: string,
    tx?: DatabaseTransaction,
  ): Promise<ApprovalData | null>;
  createApprovalRequest({
    requestedByUserId,
    reviewerRole,
    approvalType,
    title,
    status,
    data,
    tx,
  }: {
    requestedByUserId: string;
    reviewerRole: string;
    approvalType: string;
    title: string;
    status: string;
    data: object;
    tx?: DatabaseTransaction;
  }): Promise<void>;
  changeApprovalStatus({
    id,
    status,
    reviewedById,
    tx,
  }: {
    id: string;
    status: string;
    reviewedById: string;
    tx?: DatabaseTransaction;
  }): Promise<void>;
}
