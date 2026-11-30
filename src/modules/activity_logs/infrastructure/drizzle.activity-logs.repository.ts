import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  ActivityLogData,
  ActivityLogsRepositoryInterface,
} from '../domain/port/activity-logs.repository.port';

@Injectable()
export class DrizzleActivityLogsRepository implements ActivityLogsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<ActivityLogData[]> {
    throw new Error('Not implemented');
  }
}
