import type { activityLogs } from '../../../../database/schema/activity_logs';

export const ACTIVITY_LOGS_REPOSITORY_PORT: unique symbol = Symbol(
  'ACTIVITY_LOGS_REPOSITORY_PORT',
);

export type ActivityLogData = typeof activityLogs.$inferSelect;

export interface ActivityLogsRepositoryInterface {
  index(): Promise<ActivityLogData[]>;
}
