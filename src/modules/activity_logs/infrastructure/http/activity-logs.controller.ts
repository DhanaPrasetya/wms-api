import { Controller, Get, Query } from '@nestjs/common';
import { ActivityLogsService } from '../../application/activity-logs.service';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { IndexDto } from './dto/index.dto';

@Controller('activity-logs')
export class ActivityLogsController {
  constructor(private readonly activityLogsService: ActivityLogsService) {}

  @Auth({ allowedRoles: [UserRolesEnum.ROOT_ADMIN] })
  @StandardResponse()
  @Get()
  async getProducts(@Query() query: IndexDto) {
    return await this.activityLogsService.index({
      page: query.page,
      limit: query.limit,
      userId: query.user_id,
      aiAgent: query.ai_agent,
      operation: query.operation,
      date: query.date,
    });
  }
}
