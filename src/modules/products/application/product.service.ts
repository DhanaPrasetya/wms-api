import {
  Injectable,
  Inject,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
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
import {
  database,
  type DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import UomService from '../../uom_metrics/application/uom.service';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

export type RequestProductAdditionData = {
  name: string;
  title: string;
  ean_code: string;
  description?: string;
  uom_metrics: {
    barcode: string;
    barcode_type: string;
    uom_name: string;
    multiplier: number;
    metric_name: string;
    is_base_uom: boolean;
  }[];
};

@Injectable()
export default class ProductService {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryInterface,
    private readonly approvalService: ApprovalService,

    private readonly activityLogsService: ActivityLogsService,
    private readonly uomService: UomService,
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
    aiAgent: boolean,
  ): Promise<void> {
    let baseUomCount: number = 0;

    for (const uom of param.uom_metrics) {
      if (uom.is_base_uom) {
        baseUomCount += 1;

        if (baseUomCount > 1) {
          throw new BadRequestException('Only one base UOM is allowed !');
        }
      }
    }

    const uomBarcodes: string[] = param.uom_metrics.map((uom) => uom.barcode);

    await this.db.transaction(
      async (tx) => {
        const existingProduct: ProductData | null =
          await this.productRepository.findByEanCode(param.ean_code, tx);

        if (existingProduct) {
          throw new ConflictException(
            `Product with EAN code ${param.ean_code} already exists.`,
          );
        }

        const isDuplicateUomBarcodeExist: boolean =
          await this.uomService.isDuplicateUomBarcodeExist(uomBarcodes, tx);

        if (isDuplicateUomBarcodeExist) {
          throw new ConflictException(
            'One or more UOM barcodes already exist in the system.',
          );
        }

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          approvalType: ApprovalTypeEnum.PRODUCT_ADDITION,
          reviewerRole: UserRolesEnum.MANAGER,
          title: param.title,
          data: param,
          tx,
        });

        await this.activityLogsService.createLog({
          userId,
          aiAgent,
          operation: ActivityLogsOperationEnum.CREATE,
          description: `User requested product addition with title: ${param.title}.`,
          tx,
        });
      },
      {
        isolationLevel: 'serializable',
      },
    );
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

  public async isProductExist(
    productIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    return this.productRepository.isProductExist(productIds, tx);
  }
}
