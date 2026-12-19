import { Injectable, Inject, ConflictException } from '@nestjs/common';
import { PRODUCT_REPOSITORY_PORT } from '../domain/port/product.repository.port';
import type {
  ProductData,
  ProductRepositoryInterface,
  ProductsInsertData,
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
  title: string;
  products: {
    name: string;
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
    let eanCodesArray: string[] = [];

    for (const product of param.products) {
      if (eanCodesArray.includes(product.ean_code)) {
        throw new ConflictException(
          `Duplicate EAN code found: ${product.ean_code}`,
        );
      }
      eanCodesArray.push(product.ean_code);
    }

    for (const product of param.products) {
      const baseUomCount: number = product.uom_metrics.filter(
        (uom) => uom.is_base_uom,
      ).length;

      if (baseUomCount > 1) {
        throw new ConflictException(
          'Only one base UOM is allowed for each product!',
        );
      }
    }

    const uomBarcodes: string[] = param.products
      .flatMap((product) => product.uom_metrics)
      .map((uom) => uom.barcode);

    await this.db.transaction(
      async (tx) => {
        const existingProduct: boolean =
          await this.productRepository.isDuplicateEansCodeExist(
            eanCodesArray,
            tx,
          );

        if (existingProduct) {
          throw new ConflictException(
            `One or more ean codes already exists in the system.`,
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
          reviewerRole: UserRolesEnum.DIRECTOR,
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
        isolationLevel: 'read committed',
      },
    );
  }

  public async insertProducts(
    data: ProductsInsertData,
    tx?: DatabaseTransaction,
  ): Promise<ProductData[]> {
    const productData: ProductData[] = await this.productRepository.batchInsert(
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
