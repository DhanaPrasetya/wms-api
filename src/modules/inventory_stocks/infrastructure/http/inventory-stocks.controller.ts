import {
  Body,
  Controller,
  ParseArrayPipe,
  Patch,
  Param,
  ParseUUIDPipe,
  Get,
} from '@nestjs/common';
import { InventoryStocksService } from '../../application/inventory-stocks.service';
import { UserRolesEnum } from '../../../../enums/userRoles';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { UnpackInventoryStockDto } from './dto/unpack-inventory-stock.dto';
import { MoveInventoryStockDto } from './dto/move-inventory-stock.dto';
import { MergeInventoryStockDto } from './dto/merge-inventory-stock.dto';
import { TransferInventoryStockDto } from './dto/transfer-inventory-stock.dto';

@Controller('inventory-stocks')
export class InventoryStocksController {
  constructor(
    private readonly inventoryStocksService: InventoryStocksService,
  ) {}

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Patch(':id/merge')
  async mergeStockWithTheSameBatchIdIntoTargetedId(
    @Body(new ParseArrayPipe({ items: MergeInventoryStockDto }))
    body: MergeInventoryStockDto[],
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.inventoryStocksService.mergeInventoryStock(body, id, user.sub);
  }

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Patch(':id/unpack')
  async unpackInventoryStock(
    @Body(new ParseArrayPipe({ items: UnpackInventoryStockDto }))
    body: UnpackInventoryStockDto[],
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.inventoryStocksService.unpackInventoryStock(body, id, user.sub);
  }

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Patch(':id/transfer')
  async transferInventoryStock(
    @Body(new ParseArrayPipe({ items: TransferInventoryStockDto }))
    body: TransferInventoryStockDto[],
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.inventoryStocksService.transferInventoryStock(
      body,
      id,
      user.sub,
    );
  }

  @Auth({
    allowedRoles: [UserRolesEnum.INVENTORY, UserRolesEnum.INVENTORY_MANAGER],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Patch('move')
  async moveInventoryStock(
    @Body(new ParseArrayPipe({ items: MoveInventoryStockDto }))
    body: MoveInventoryStockDto[],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.inventoryStocksService.moveInventoryStock(body, user.sub);
  }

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
  async getInventoryStocks(
    @Body(new ParseArrayPipe({ items: MoveInventoryStockDto }))
    body: MoveInventoryStockDto[],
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
  async getInventoryStockDetails(
    @Body(new ParseArrayPipe({ items: MoveInventoryStockDto }))
    body: MoveInventoryStockDto[],
    @CurrentUser() user: AuthenticatedUser,
  ) {}
}
