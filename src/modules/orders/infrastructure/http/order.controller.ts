import { Controller, Post, Body, Delete, Param } from '@nestjs/common';
import { OrderService } from '../../application/order.service';
import { UserRolesEnum } from '../../../../enums/userRoles';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { RequestCustomerOrderApprovalDto } from './dto/request-customer-order-approval.dto';
import { OrderNumberParamDto } from './dto/order-number-param.dto';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Auth({ allowedRoles: [UserRolesEnum.PURCHASING] })
  @StandardResponse()
  @Post()
  async insertCustomerOrder(
    @Body() body: RequestCustomerOrderApprovalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.orderService.requestCustomerOrderApproval(body, user.sub);
  }

  @Auth({ allowedRoles: [UserRolesEnum.PURCHASING] })
  @StandardResponse()
  @Delete(':order_number')
  async cancelCustomerOrder(
    @Param() param: OrderNumberParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.orderService.cancelCustomerOrder(param.order_number, user.sub);
  }

  // deduct stock from reserved_quantity when goods leaving the warehouse

  //   @Auth({ allowedRoles: [UserRolesEnum.INVENTORY] })
  // @StandardResponse()
  // @Patch('/process/:order_number')
  // async processCustomerOrder(
  //   @Body() body: ProcessCustomerOrderDto,
  //   @CurrentUser() user: AuthenticatedUser,
  // ) {
  //   await this.orderService.;
  // }
}
