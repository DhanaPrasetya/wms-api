import { Inject, Injectable } from '@nestjs/common';
import { ACTIVITY_LOGS_REPOSITORY_PORT } from '../domain/port/activity-logs.repository.port';
import type { ActivityLogsRepositoryInterface } from '../domain/port/activity-logs.repository.port';

@Injectable()
export class ActivityLogsService {
  constructor(
    @Inject(ACTIVITY_LOGS_REPOSITORY_PORT)
    private readonly repository: ActivityLogsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
