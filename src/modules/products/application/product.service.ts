import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { PRODUCT_REPOSITORY_PORT } from '../domain/port/product.repository.port';
import type {
  ProductData,
  ProductInsertData,
  ProductRepositoryInterface,
} from '../domain/port/product.repository.port';
import { defaultPage, defaultLimit } from '../../../enums/pagination';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { UserRolesEnum } from '../../../enums/userRoles';
import ApprovalService from '../../approvals/application/approval.service';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

export type RequestProductAdditionData = {
  name: string;
  title: string;
  ean_code: string;
  description?: string;
  uom_metrics: {
    itf_14: string;
    uom_name: string;
    multiplier: number;
    metric_name: string;
    is_base_uom: boolean;
  }[];
};

@Injectable()
export default class ProductService {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryInterface,
    @Inject(ApprovalService)
    private readonly approvalService: ApprovalService,
  ) {}

  public async index(
    page: number = defaultPage,
    limit: number = defaultLimit,
    order_by: string,
    name?: string,
  ): Promise<ProductData[]> {
    const data: ProductData[] = await this.productRepository.index(
      page,
      limit,
      order_by,
      name,
    );
    return data;
  }

  public async requestProductAddition(
    userId: string,
    param: RequestProductAdditionData,
  ): Promise<void> {
    for (const uom of param.uom_metrics) {
      // Validate that only one base UOM is allowed
      let totalUomCount: number = 0;
      let baseUomCount: number = 0;

      if (totalUomCount >= 10) {
        throw new BadRequestException(
          'Maximum of 10 UOM metrics are allowed !',
        );
      }

      if (uom.is_base_uom) {
        baseUomCount += 1;
      }
      if (baseUomCount > 1) {
        throw new BadRequestException('Only one base UOM is allowed !');
      }
      totalUomCount += 1;
    }

    await this.approvalService.createApprovalRequest({
      requestedByUserId: userId,
      approvalType: ApprovalTypeEnum.PRODUCT_ADDITION,
      reviewerRole: UserRolesEnum.MANAGER,
      title: param.title,
      data: param,
    });
  }

  public async insertProduct(
    data: ProductInsertData,
    tx?: DatabaseTransaction,
  ): Promise<ProductData> {
    const productData: ProductData = await this.productRepository.insert(
      data,
      tx,
    );
    return productData;
  }
}
