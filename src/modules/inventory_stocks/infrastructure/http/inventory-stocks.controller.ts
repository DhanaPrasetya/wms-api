import {
  Body,
  Controller,
  ParseArrayPipe,
  Patch,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { InventoryStocksService } from '../../application/inventory-stocks.service';
import { UserRolesEnum } from '../../../../enums/userRoles';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { InventoryStockUnpackDto } from './dto/inventory-stock-unpack.dto';
import { MoveInventoryStockDto } from './dto/move-inventory-stock.dto';
import { InventoryStockMergeDto } from './dto/inventory-stock-merge.dto';

@Controller('inventory-stocks')
export class InventoryStocksController {
  constructor(
    private readonly inventoryStocksService: InventoryStocksService,
  ) {}

  @Auth(UserRolesEnum.INVENTORY)
  @StandardResponse()
  @Patch(':id/merge')
  async mergeStockWithTheSameBatchIdIntoTargetedId(
    @Body() body: InventoryStockMergeDto,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.inventoryStocksService.mergeStockData(
      body.inventory_stock_id,
      id,
      user.id,
    );
  }

  @Auth(UserRolesEnum.INVENTORY)
  @StandardResponse()
  @Patch(':id/unpack')
  async unpackInventoryStock(
    @Body(new ParseArrayPipe({ items: InventoryStockUnpackDto }))
    body: InventoryStockUnpackDto[],
    @CurrentUser() user: AuthenticatedUser,
  ) {}

  @Auth(UserRolesEnum.INVENTORY)
  @StandardResponse()
  @Patch('move')
  async moveInventoryStock(
    @Body(new ParseArrayPipe({ items: MoveInventoryStockDto }))
    body: MoveInventoryStockDto[],
    @CurrentUser() user: AuthenticatedUser,
  ) {}
}
