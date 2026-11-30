import { Controller, Post, Body } from '@nestjs/common';
import PurchaseOrderService from '../../application/purchase-order.service';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { CurrentUser } from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { RequestPurchaseOrderDto } from './dto/request-purchase-order.dto';

@Controller('purchase-orders')
export class PurchaseOrderController {
  constructor(private readonly purchaseOrderService: PurchaseOrderService) {}

  @Auth(UserRolesEnum.PURCHASING)
  @StandardResponse()
  @Post()
  async requestProductAddition(
    @Body() body: RequestPurchaseOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.purchaseOrderService.createPurchaseOrder(user.id, body);
  }
}
