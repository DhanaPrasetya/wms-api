import {
  Controller,
  Get,
  Query,
  ParseUUIDPipe,
  Param,
  Body,
} from '@nestjs/common';
import ApprovalService from '../../application/approval.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { IndexDto } from './dto/index.dto';
import { ChangeApprovalDto } from './dto/changeApproval.dto';

@Controller('approvals')
export default class ApprovalsController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Auth('Manager', 'Accountant')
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

  @Auth('Manager', 'Accountant')
  @StandardResponse()
  @Get()
  async changeApprovalStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() data: ChangeApprovalDto,
  ) {
    await this.approvalService.changeApprovalStatus({
      id,
      status: data.status,
      reviewedById: user.id,
      reviewerRole: user.role,
    });

    return { message: 'Approval status changed successfully' };
  }
}
