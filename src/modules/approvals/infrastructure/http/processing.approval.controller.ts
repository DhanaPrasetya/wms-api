import { Controller, Patch, ParseUUIDPipe, Param, Body } from '@nestjs/common';
import ProcessingApprovalService from '../../application/processing.approval.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { ChangeApprovalDto } from './dto/changeApproval.dto';
import { UserRolesEnum } from '../../../../enums/userRoles';

@Controller('approvals')
export default class ApprovalsController {
  constructor(
    private readonly processingApprovalService: ProcessingApprovalService,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.ACCOUNTANT,
      UserRolesEnum.DIRECTOR,
    ],
  })
  @StandardResponse()
  @Patch(':id')
  async changeApprovalStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() data: ChangeApprovalDto,
  ) {
    await this.processingApprovalService.changeApprovalStatus({
      id,
      status: data.status,
      reviewedById: user.sub,
      reviewerRole: user.role,
      aiAgent: user.ai_agent,
    });

    return { message: 'Approval status changed successfully' };
  }
}
