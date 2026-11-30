import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import type { ApprovalRepositoryInterface } from '../domain/port/approval.repository.port';
import { DATABASE } from '../../../database/database.module';
import { database } from '../../../database/config/drizzleConnection';
import { ApprovalData } from '../domain/port/approval.repository.port';
import { ApprovalStatusEnum, ApprovalTypeEnum } from '../../../enums/approvals';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import ProductService from '../../products/application/product.service';
import type { RequestProductAdditionData } from '../../products/application/product.service';
import type {
  ProductData,
  ProductInsertData,
} from '../../products/domain/port/product.repository.port';
import UomService from '../../uom_metrics/application/uom.service';

@Injectable()
export default class ProcessingApprovalService {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
    @Inject(APPROVAL_REPOSITORY_PORT)
    private readonly approvalRepository: ApprovalRepositoryInterface,
    private readonly productService: ProductService,
    private readonly uomService: UomService,
  ) {}

  private async processApprovedProductAddition(
    payload: RequestProductAdditionData,
    tx: DatabaseTransaction,
  ): Promise<void> {
    const productData: ProductInsertData = {
      name: payload.name,
      ean_code: payload.ean_code,
      description: payload.description,
    };

    const returnedProductData: ProductData =
      await this.productService.insertProduct(productData, tx);

    await this.uomService.insertMultipleUom(
      returnedProductData.id,
      payload.uom_metrics,
      tx,
    );
  }

  private async processApprovedProductUpdate(): Promise<void> {}

  private async processApprovedProductSelling(): Promise<void> {}

  public async changeApprovalStatus({
    id,
    status,
    reviewedById,
    reviewerRole,
  }: {
    id: string;
    status: string;
    reviewedById: string;
    reviewerRole: string;
  }): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        // Start a database transaction

        const approvalData: ApprovalData | null =
          await this.approvalRepository.findByIdAndReviewerRole(
            id,
            reviewerRole,
            tx,
          );

        if (!approvalData) {
          throw new NotFoundException(`Approval request not found !`);
        }

        if (approvalData.status !== ApprovalStatusEnum.PENDING) {
          throw new BadRequestException(
            `Approval request is not in a pending state !`,
          );
        }

        await this.approvalRepository.changeApprovalStatus({
          id,
          status,
          reviewedById,
          tx,
        });

        if (status === ApprovalStatusEnum.APPROVED) {
          switch (approvalData.approval_type) {
            case ApprovalTypeEnum.PRODUCT_ADDITION:
              await this.processApprovedProductAddition(
                approvalData.payload as RequestProductAdditionData,
                tx,
              );
              break;
            case ApprovalTypeEnum.PRODUCT_UPDATE:
              await this.processApprovedProductUpdate();
              break;
            case ApprovalTypeEnum.SELLING_PRODUCT:
              await this.processApprovedProductSelling();
              break;
            default:
              throw new BadRequestException(
                `Unsupported approval type: ${approvalData.approval_type}`,
              );
          }
        }
      },
      {
        isolationLevel: 'read committed', // Set the isolation level to 'read committed' for this transaction
      },
    );
  }
}
