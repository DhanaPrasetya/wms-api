import { Controller, Post, Body, Patch, Delete, Get } from '@nestjs/common';
import { UserRolesEnum } from '../../../../enums/userRoles';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { WarehouseLocationsService } from '../../application/warehouse-locations.service';
import { RequestWarehouseLocationsAdditionDto } from './dto/request-warehouse-locations-addition-approval';
import { RequestWarehouseLocationUpdateDto } from './dto/request-warehouse-locations-update-approval';

@Controller('warehouse-locations')
export class WarehouseLocationsController {
  constructor(
    private readonly warehouseLocationService: WarehouseLocationsService,
  ) {}

  @Auth({ allowedRoles: [UserRolesEnum.INVENTORY_MANAGER] })
  @StandardResponse()
  @Post()
  async requestWarehouseLocationsAddition(
    @Body() body: RequestWarehouseLocationsAdditionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.warehouseLocationService.requestWarehouseLocationsAddition(
      body,
      user.sub,
    );
  }

  @Auth({ allowedRoles: [UserRolesEnum.INVENTORY_MANAGER] })
  @StandardResponse()
  @Patch()
  async requestWarehouseLocationsUpdate(
    @Body() body: RequestWarehouseLocationUpdateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.warehouseLocationService.requestWarehouseLocationsUpdate(
      body,
      user.sub,
    );
  }

  @Auth({ allowedRoles: [UserRolesEnum.INVENTORY_MANAGER] })
  @StandardResponse()
  @Delete()
  async requestWarehouseThatHaveNoStockSoftDeletion(
    @Body() body: RequestWarehouseLocationUpdateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.INVENTORY,
    ],
  })
  @StandardResponse()
  @Get()
  async getWarehouseLocations(
    @Body() body: RequestWarehouseLocationUpdateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.DIRECTOR,
      UserRolesEnum.INVENTORY,
    ],
  })
  @StandardResponse()
  @Get(':id/details')
  async getWarehouseLocationDetails(
    @Body() body: RequestWarehouseLocationUpdateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {}
}
