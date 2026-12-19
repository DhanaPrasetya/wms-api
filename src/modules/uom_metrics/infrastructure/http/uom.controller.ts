import { Body, Controller, Patch } from '@nestjs/common';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import UomService from '../../application/uom.service';
import { RequestUomSellingPriceUpdateApprovalDto } from './dto/request-uom-selling-price-update-approval';

@Controller('uoms')
export default class UomController {
  constructor(private readonly uomService: UomService) {}

  @Auth({ allowedRoles: [UserRolesEnum.PURCHASING], isAnMcpTool: true })
  @StandardResponse()
  @Patch('/selling-price')
  async requestSellingPriceUpdate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() request: RequestUomSellingPriceUpdateApprovalDto,
  ) {
    await this.uomService.requestSellingPriceUpdateApproval(user.sub, request);
  }

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
  })
  @StandardResponse()
  @Patch('/photo')
  async updateUomPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Body() request: RequestUomSellingPriceUpdateApprovalDto,
  ) {}
}
