import { Controller, Post, Body, Delete } from '@nestjs/common';
import { OrderService } from '../../application/order.service';
import { UserRolesEnum } from '../../../../enums/userRoles';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { RequestCustomerOrderApprovalDto } from './dto/request-customer-order-approval.dto';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Auth(UserRolesEnum.PURCHASING)
  @StandardResponse()
  @Post()
  async createPurchaseOrder(
    @Body() body: RequestCustomerOrderApprovalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.orderService.requestCustomerOrderApproval(body, user.id);
  }

  @Auth(UserRolesEnum.PURCHASING)
  @StandardResponse()
  @Delete()
  async cancelPurchaseOrder(
    @Body() body: ,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.orderService.requestCustomerOrderCancellation(body, user.id);
  }
}
