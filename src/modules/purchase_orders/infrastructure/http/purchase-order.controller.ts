import { Controller, Post, Body, Param, Patch, Delete } from '@nestjs/common';
import PurchaseOrderService from '../../application/purchase-order.service';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { CurrentUser } from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { RequestPurchaseOrderDto } from './dto/request-purchase-order.dto';
import { ValidatePurchaseOrderItemsDto } from './dto/validate-purchase-order-items.dto';
import { PurchaseOrderNumberParamDto } from './dto/purchase-order-number-param.dto';

@Controller('purchase-orders')
export class PurchaseOrderController {
  constructor(private readonly purchaseOrderService: PurchaseOrderService) {}

  @Auth({ allowedRoles: [UserRolesEnum.PURCHASING], isAnMcpTool: true })
  @StandardResponse()
  @Post()
  async createPurchaseOrder(
    @Body() body: RequestPurchaseOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.purchaseOrderService.createPurchaseOrder(
      user.sub,
      body,
      user.ai_agent,
    );
  }

  @Auth({
    allowedRoles: [
      UserRolesEnum.PURCHASING,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.INVENTORY,
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.ACCOUNTANT,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Post()
  async getPurchaseOrderData(
    @Body() body: RequestPurchaseOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.purchaseOrderService.createPurchaseOrder(
      user.sub,
      body,
      user.ai_agent,
    );
  }

  @Auth({
    allowedRoles: [
      UserRolesEnum.PURCHASING,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.INVENTORY,
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.ACCOUNTANT,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Post('/:po_number/details')
  async getPurchaseOrderDetails(
    @Body() body: RequestPurchaseOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Patch(':po_number/validate')
  async validatePurchaseOrderData(
    @Body() body: ValidatePurchaseOrderItemsDto,
    @Param('po_number') po_number: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.purchaseOrderService.validatePurchaseOrderProducts(
      user.sub,
      po_number,
      body,
    );
  }

  @Auth({ allowedRoles: [UserRolesEnum.PURCHASING], isAnMcpTool: true })
  @StandardResponse()
  @Delete(':po_number/cancel')
  async cancelOpenedPurchaseOrder(
    @Param('po_number') param: PurchaseOrderNumberParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.purchaseOrderService.cancelOpenedPurchaseOrder(
      param.po_number,
      user.sub,
      user.ai_agent,
    );
  }
}
