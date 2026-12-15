import { Body, Controller, Get, Query, Post } from '@nestjs/common';
import ProductService from '../../application/product.service';
import {
  Auth,
  CurrentUser,
} from '../../../../common/decorators/auth.decorators';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { StandardResponse } from '../../../../common/decorators/standard-response.decorators';
import { IndexDto } from './dto/index.dto';
import { RequestProductsadditionDto } from './dto/request-products-addition.dto';
import { UserRolesEnum } from '../../../../enums/userRoles';

@Controller('products')
export default class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Auth({
    allowedRoles: [
      UserRolesEnum.MANAGER,
      UserRolesEnum.INVENTORY,
      UserRolesEnum.PURCHASING,
    ],
  })
  @StandardResponse()
  @Get()
  async getProducts(@Query() query: IndexDto) {
    const products: object[] | undefined = await this.productService.index(
      query.page,
      query.limit,
      query.order_by,
      query.name,
    );
    return products;
  }

  @Auth({ allowedRoles: [UserRolesEnum.INVENTORY] })
  @StandardResponse()
  @Post()
  async requestProductAddition(
    @Body() body: RequestProductsadditionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.productService.requestProductAddition(
      user.sub,
      body,
      user.ai_agent,
    );
  }
}
