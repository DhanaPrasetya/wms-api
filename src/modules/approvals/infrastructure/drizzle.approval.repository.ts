import { Injectable, Inject } from '@nestjs/common';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { DATABASE } from '../../../database/database.module';
import { database } from '../../../database/config/drizzleConnection';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import * as schema from '../../../database/schema/index';

import type {
  ApprovalRepositoryInterface,
  ApprovalData,
  IndexParams,
} from '../domain/port/approval.repository.port';

@Injectable()
export default class DrizzleApprovalRepository implements ApprovalRepositoryInterface {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
  ) {}

  public async index({
    reviewerRole,
    page,
    limit,
    order_by,
    requestedById,
    status,
    type,
  }: IndexParams): Promise<ApprovalData[]> {
    const offset: number = (page - 1) * limit;
    const conditions: SQL[] = [
      eq(schema.approvals.reviewer_role, reviewerRole),
    ];

    if (requestedById) {
      conditions.push(eq(schema.approvals.requested_by, requestedById));
    }
    if (status) {
      conditions.push(eq(schema.approvals.status, status));
    }
    if (type) {
      conditions.push(eq(schema.approvals.approval_type, type));
    }

    return this.db
      .select()
      .from(schema.approvals)
      .where(and(...conditions))
      .orderBy(
        order_by === 'asc'
          ? asc(schema.approvals.created_at)
          : desc(schema.approvals.created_at),
      )
      .limit(limit)
      .offset(offset);
  }

  public async findByIdAndReviewerRole(
    id: string,
    reviewerRole: string,
    tx?: DatabaseTransaction,
  ): Promise<ApprovalData | null> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

    const approval: ApprovalData | undefined =
      await executor.query.approvals.findFirst({
        where: and(
          eq(schema.approvals.id, id),
          eq(schema.approvals.reviewer_role, reviewerRole),
        ),
      });

    return approval ?? null;
  }

  public async changeApprovalStatus({
    id,
    status,
    reviewedById,
    tx,
  }: {
    id: string;
    status: string;
    reviewedById: string;
    tx?: DatabaseTransaction;
  }): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;
    await executor
      .update(schema.approvals)
      .set({
        status,
        reviewed_by: reviewedById,
        reviewed_at: new Date(),
      })
      .where(eq(schema.approvals.id, id));
  }

  public async createApprovalRequest({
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
  }): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    await executor.insert(schema.approvals).values({
      requested_by: requestedByUserId,
      approval_type: approvalType,
      title,
      payload: data,
      status,
      reviewer_role: reviewerRole,
    });
  }
}
