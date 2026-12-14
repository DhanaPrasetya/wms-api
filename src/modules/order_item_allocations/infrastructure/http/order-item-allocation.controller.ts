import { Controller, Get, Query } from '@nestjs/common';
import ApprovalService from '../../application/order-item-allocation.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { IndexDto } from './dto/index.dto';

@Controller('approvals')
export default class OrderItemAllocationController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Auth({ allowedRoles: ['Manager', 'Accountant'] })
  @StandardResponse()
  @Get()
  async getApprovals(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: IndexDto,
  ) {
    void user;
    void query;
    return await this.approvalService.index();
  }
}
