import { ActivityLogDataIndex } from '../../infrastructure/drizzle.activity-logs.repository';
import { ActivityLogsOperationEnum } from '../../../../enums/activityLogsOperation';
import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const ACTIVITY_LOGS_REPOSITORY_PORT: unique symbol = Symbol(
  'ACTIVITY_LOGS_REPOSITORY_PORT',
);

export type CreateLogParams = {
  userId: string;
  operation: ActivityLogsOperationEnum;
  aiAgent: boolean;
  description: string;
  tx?: DatabaseTransaction;
};

export type IndexParams = {
  page: number;
  limit: number;
  userId?: string;
  aiAgent?: boolean;
  operation?: ActivityLogsOperationEnum;
  date?: Date;
};

export interface ActivityLogsRepositoryInterface {
  index(params: IndexParams): Promise<ActivityLogDataIndex[]>;
  createLog(params: CreateLogParams): Promise<void>;
}
