import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  ActivityLogsRepositoryInterface,
  CreateLogParams,
  IndexParams,
} from '../domain/port/activity-logs.repository.port';
import { and, between, desc, eq } from 'drizzle-orm';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

type ActivityLogData = typeof schema.activityLogs.$inferSelect;

export interface ActivityLogDataIndex extends ActivityLogData {
  user_name: string | null;
  role: string | null;
}

@Injectable()
export class DrizzleActivityLogsRepository implements ActivityLogsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(params: IndexParams): Promise<ActivityLogDataIndex[]> {
    console.info('ai agents:', params.aiAgent);

    let dateRangeCondition: ReturnType<typeof between> | undefined = undefined;
    if (params.date) {
      const startOfDay: Date = new Date(params.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay: Date = new Date(params.date);
      endOfDay.setHours(23, 59, 59, 999);
      dateRangeCondition = between(
        schema.activityLogs.created_at,
        startOfDay,
        endOfDay,
      );
    }

    return this.db
      .select({
        id: schema.activityLogs.id,
        user_id: schema.activityLogs.user_id,
        ai_agent: schema.activityLogs.ai_agent,
        operation: schema.activityLogs.operation,
        created_at: schema.activityLogs.created_at,
        description: schema.activityLogs.description,
        user_name: schema.users.name,
        role: schema.users.role,
      })
      .from(schema.activityLogs)
      .leftJoin(schema.users, eq(schema.activityLogs.user_id, schema.users.id))
      .where(
        and(
          params.userId
            ? eq(schema.activityLogs.user_id, params.userId)
            : undefined,
          params.aiAgent !== undefined
            ? eq(schema.activityLogs.ai_agent, params.aiAgent)
            : undefined,
          params.operation
            ? eq(schema.activityLogs.operation, params.operation)
            : undefined,
          dateRangeCondition,
        ),
      )
      .orderBy(desc(schema.activityLogs.created_at))
      .limit(params.limit)
      .offset((params.page - 1) * params.limit);
  }

  public async createLog(params: CreateLogParams): Promise<void> {
    const executor: typeof this.db | DatabaseTransaction = params.tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

    await executor.insert(schema.activityLogs).values({
      user_id: params.userId,
      operation: params.operation,
      ai_agent: params.aiAgent,
      description: params.description,
    });
  }
}
