import {
  Controller,
  Get,
  Query,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import ApprovalService from '../../application/approval.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { IndexDto } from './dto/index.dto';
import { UserRolesEnum } from '../../../../enums/userRoles';

@Controller('approvals')
export default class ApprovalsController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Auth({
    allowedRoles: [UserRolesEnum.MANAGER, UserRolesEnum.ACCOUNTANT],
  })
  @StandardResponse()
  @Get()
  async getApprovals(
    @CurrentUser() user: AuthenticatedUser,
    @Query() reqQuery: IndexDto,
  ) {
    return await this.approvalService.index({
      reviewerRole: user.role,
      page: reqQuery.page,
      limit: reqQuery.limit,
      order_by: reqQuery.order_by,
      requestedById: reqQuery.requested_by,
      status: reqQuery.status,
      type: reqQuery.type,
    });
  }

  @Auth()
  @StandardResponse()
  @Delete(':id')
  async deleteSelfPendingApprovalRequest(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.approvalService.deleteSelfPendingApprovalRequest(
      id,
      user.sub,
      user.ai_agent,
    );
  }
}
