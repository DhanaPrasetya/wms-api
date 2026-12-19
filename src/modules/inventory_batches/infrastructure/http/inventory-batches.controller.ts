import { Controller, Get, Query } from '@nestjs/common';
import { InventoryBatchesService } from '../../application/inventory-batches.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { MergeInventoryStockDto } from '../../../inventory_stocks/infrastructure/http/dto/merge-inventory-stock.dto';

@Controller('inventory-batches')
export class InventoryBatchesController {
  constructor(
    private readonly inventoryBatchesService: InventoryBatchesService,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY,
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.DIRECTOR,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Get()
  async getInventoryBatchData(
    @Body(new ParseArrayPipe({ items: MergeInventoryStockDto }))
    body: MergeInventoryStockDto[],
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY,
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.DIRECTOR,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Get(':id/details')
  async getInventoryBatchDetails(
    @Body(new ParseArrayPipe({ items: MergeInventoryStockDto }))
    body: MergeInventoryStockDto[],
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {}
}
