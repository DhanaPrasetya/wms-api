import { Module, Global } from '@nestjs/common';
import { ACTIVITY_LOGS_REPOSITORY_PORT } from '../domain/port/activity-logs.repository.port';
import { ActivityLogsService } from '../application/activity-logs.service';
import { DrizzleActivityLogsRepository } from './drizzle.activity-logs.repository';
import { ActivityLogsController } from './http/activity-logs.controller';

@Global()
@Module({
  controllers: [ActivityLogsController],
  providers: [
    ActivityLogsService,
    {
      provide: ACTIVITY_LOGS_REPOSITORY_PORT,
      useClass: DrizzleActivityLogsRepository,
    },
  ],
  exports: [ActivityLogsService],
})
export class ActivityLogsModule {}
