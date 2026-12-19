import { Controller, Get } from '@nestjs/common';
import { StockMovementsService } from '../../application/stock-movements.service';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';

@Controller('stock-movements')
export class StockMovementsController {
  constructor(private readonly stockMovementsService: StockMovementsService) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.INVENTORY_MANAGER,
      UserRolesEnum.INVENTORY,
      UserRolesEnum.DIRECTOR,
    ],
    isAnMcpTool: true,
  })
  @StandardResponse()
  @Get()
  async getStockMovements(@Query() query: IndexDto) {}
}
