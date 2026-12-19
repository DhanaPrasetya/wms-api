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
  UomDataWithProductAndStocks,
  UomData,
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

export interface RequestUomSellingPriceUpdateApproval {
  title: string;
  uoms: {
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
    uoms: UomInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (uoms.length === 0) {
      return;
    }

    return await this.uomRepository.batchInsert(uoms, tx);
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

    for (const uom of request.uoms) {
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
          reviewerRole: UserRolesEnum.DIRECTOR,
          approvalType: ApprovalTypeEnum.UOM_PRICE_UPDATE,
          title: request.title,
          data: request.uoms,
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

  public async batchFetchDataRequiredForSellingProductsSortedByExpiredDate(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomDataWithProductAndStocks[]> {
    const uoms: UomDataWithProductAndStocks[] =
      await this.uomRepository.batchFetchProductsStockSortedByExpDate(
        uomIds,
        tx,
      );

    return uoms;
  }

  public async batchFetchUomData(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomData[]> {
    return await this.uomRepository.batchFetchUomData(uomIds, tx);
  }
}
