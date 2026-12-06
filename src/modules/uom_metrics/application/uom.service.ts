import { ActivityLogsService } from './../../activity_logs/application/activity-logs.service';
import {
  Injectable,
  Inject,
  UnprocessableEntityException,
  BadRequestException,
} from '@nestjs/common';
import { UOM_REPOSITORY_PORT } from '../domain/port/uom.repository.port';
import type {
  UomRepositoryInterface,
  UomInsertData,
  UomPriceSellingPriceUpdateDataPayload,
} from '../domain/port/uom.repository.port';
import type {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import ApprovalService from '../../approvals/application/approval.service';
import { UserRolesEnum } from '../../../enums/userRoles';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { DATABASE } from '../../../database/database.module';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

export type UomData = {
  barcode: string;
  barcode_type: string;
  uom_name: string;
  multiplier: number;
  metric_name: string;
  is_base_uom: boolean;
};

export interface RequestUomSellingPriceUpdateApproval {
  title: string;
  payload: {
    id: string;
    selling_price: number;
  }[];
}

@Injectable()
export default class UomService {
  constructor(
    @Inject(UOM_REPOSITORY_PORT)
    private readonly uomRepository: UomRepositoryInterface,
    private readonly approvalService: ApprovalService,
    private readonly ActivityLogsService: ActivityLogsService,
    @Inject(DATABASE)
    private readonly db: typeof database,
  ) {}

  public async insertMultipleUoms(
    products: { productId: string; uoms: UomData[] }[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (products.length === 0) {
      return;
    }

    const uomInsertData: UomInsertData[] = products.flatMap(
      ({ productId, uoms }) =>
        uoms.map((uom) => ({
          product_id: productId,
          barcode: uom.barcode,
          barcode_type: uom.barcode_type,
          uom_name: uom.uom_name,
          multiplier: uom.multiplier,
          metric_name: uom.metric_name,
          is_base_uom: uom.is_base_uom,
        })),
    );

    if (uomInsertData.length === 0) {
      return;
    }

    return await this.uomRepository.batchInsert(uomInsertData, tx);
  }

  public async isDuplicateUomBarcodeExist(
    barcodes: string[],
    trx?: DatabaseTransaction,
  ): Promise<boolean> {
    return await this.uomRepository.isDuplicateUomBarcodeExist(barcodes, trx);
  }

  public async isUomExist(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    return this.uomRepository.isUomExist(uomIds, tx);
  }

  public async requestSellingPriceUpdateApproval(
    userId: string,
    request: RequestUomSellingPriceUpdateApproval,
  ): Promise<void> {
    const uomIds: string[] = [];

    for (const uom of request.payload) {
      if (uomIds.includes(uom.id)) {
        throw new BadRequestException(
          `Duplicate uom id '${uom.id}' in the request is not allowed`,
        );
      }
      uomIds.push(uom.id);
    }

    await this.db.transaction(
      async (tx) => {
        const uomsExist: boolean = await this.isUomExist(uomIds, tx);

        if (!uomsExist) {
          throw new UnprocessableEntityException(
            'One or more UOM id do not exist',
          );
        }

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          reviewerRole: UserRolesEnum.MANAGER,
          approvalType: ApprovalTypeEnum.UOM_PRICE_UPDATE,
          title: request.title,
          data: request.payload,
          tx: tx,
        });

        await this.ActivityLogsService.createLog({
          userId,
          aiAgent: false,
          operation: ActivityLogsOperationEnum.CREATE,
          description: `User requested UOM price update with title: ${request.title}.`,
          tx,
        });
      },
      { isolationLevel: 'read committed' },
    );
  }

  public async updateSellingPrice(
    uoms: UomPriceSellingPriceUpdateDataPayload,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    await this.uomRepository.batchUpdateSellingPrice(uoms, tx);
  }
}
