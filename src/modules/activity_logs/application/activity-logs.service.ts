import { Inject, Injectable } from '@nestjs/common';
import { ACTIVITY_LOGS_REPOSITORY_PORT } from '../domain/port/activity-logs.repository.port';
import type {
  ActivityLogsRepositoryInterface,
  CreateLogParams,
  IndexParams,
} from '../domain/port/activity-logs.repository.port';
import { defaultPage, defaultLimit } from '../../../enums/pagination';
import { ActivityLogDataIndex } from '../infrastructure/drizzle.activity-logs.repository';

@Injectable()
export class ActivityLogsService {
  constructor(
    @Inject(ACTIVITY_LOGS_REPOSITORY_PORT)
    private readonly repository: ActivityLogsRepositoryInterface,
  ) {}

  public async index({
    page = defaultPage,
    limit = defaultLimit,
    userId,
    aiAgent,
    operation,
    date,
  }: IndexParams): Promise<ActivityLogDataIndex[]> {
    return this.repository.index({
      page,
      limit,
      userId,
      aiAgent,
      operation,
      date,
    });
  }

  public async createLog(params: CreateLogParams): Promise<void> {
    return this.repository.createLog(params);
  }
}
