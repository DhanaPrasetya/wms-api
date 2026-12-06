import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { APPROVAL_REPOSITORY_PORT } from '../domain/port/approval.repository.port';
import type { ApprovalRepositoryInterface } from '../domain/port/approval.repository.port';
import { DATABASE } from '../../../database/database.module';
import { database } from '../../../database/config/drizzleConnection';
import { ApprovalData } from '../domain/port/approval.repository.port';
import { ApprovalStatusEnum, ApprovalTypeEnum } from '../../../enums/approvals';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import ProductService from '../../products/application/product.service';
import type {
  ProductData,
  ProductInsertPayload,
  ProductsInsertData,
} from '../../products/domain/port/product.repository.port';
import UomService from '../../uom_metrics/application/uom.service';
import PurchaseOrderService from '../../purchase_orders/application/purchase-order.service';
import type { RequestPurchaseOrderData } from '../../purchase_orders/application/purchase-order.service';
import PurchaseOrderItemsService from '../../purchase_order_items/application/purchase-order-items.service';
import type { PurchaseOrderDataReturn } from '../../purchase_orders/domain/port/purchase-order.repository.port';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';
import { WarehouseLocationsService } from '../../warehouse_locations/application/warehouse-locations.service';
import {
  InsertWarehouseLocationData,
  UpdateWarehouseLocationData,
} from '../../warehouse_locations/domain/port/warehouse-locations.repository.port';
import { UomPriceSellingPriceUpdateDataPayload } from '../../uom_metrics/domain/port/uom.repository.port';

export type ChangeApprovalStatusParams = {
  id: string;
  status: string;
  reviewedById: string;
  reviewerRole: string;
  aiAgent: boolean;
};

@Injectable()
export default class ProcessingApprovalService {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
    @Inject(APPROVAL_REPOSITORY_PORT)
    private readonly approvalRepository: ApprovalRepositoryInterface,
    private readonly productService: ProductService,
    private readonly uomService: UomService,
    private readonly purchaseOrderService: PurchaseOrderService,
    private readonly purchaseOrderItemsService: PurchaseOrderItemsService,
    private readonly activityLogsService: ActivityLogsService,
    private readonly warehouseLocationsService: WarehouseLocationsService,
  ) {}

  private async processApprovedProductAddition(
    payload: ProductInsertPayload,
    tx: DatabaseTransaction,
  ): Promise<void> {
    const productData: ProductsInsertData = payload.products.map((product) => ({
      name: product.name,
      ean_code: product.ean_code,
      description: product.description,
    }));

    // batch insert products and get the inserted product data id
    const returnedProductData: ProductData[] =
      await this.productService.insertProducts(productData, tx);

    if (returnedProductData.length !== payload.products.length) {
      throw new Error('Inserted product count does not match approval payload');
    }

    await this.uomService.insertMultipleUoms(
      payload.products.map((product, index) => ({
        productId: returnedProductData[index].id,
        uoms: product.uom_metrics,
      })),
      tx,
    );
  }

  private async processApprovedPurchaseOrderCreation(
    payload: RequestPurchaseOrderData,
    tx: DatabaseTransaction,
  ): Promise<void> {
    const purchaseOrderData: PurchaseOrderDataReturn =
      await this.purchaseOrderService.insertPurchaseOrder(payload, tx);

    await this.purchaseOrderItemsService.batchInsertPurchaseOrderItems(
      payload.items,
      purchaseOrderData.id,
      tx,
    );
  }

  private async processApprovedWarehouseLocationsAddition(
    payload: InsertWarehouseLocationData,
    tx: DatabaseTransaction,
  ): Promise<void> {
    await this.warehouseLocationsService.insertWarehouseLocations(payload, tx);
  }

  private async processApprovedWarehouseLocationsUpdate(
    payload: UpdateWarehouseLocationData,
    tx: DatabaseTransaction,
  ): Promise<void> {
    await this.warehouseLocationsService.updateWarehouseLocations(payload, tx);
  }

  public async changeApprovalStatus(
    params: ChangeApprovalStatusParams,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        // Start a database transaction

        if (
          params.status !== ApprovalStatusEnum.APPROVED &&
          params.status !== ApprovalStatusEnum.REJECTED
        ) {
          throw new BadRequestException(
            `Invalid approval status: ${params.status}`,
          );
        }

        const approvalData: ApprovalData | null =
          await this.approvalRepository.findByIdAndReviewerRole(
            params.id,
            params.reviewerRole,
            tx,
          );

        if (!approvalData) {
          throw new NotFoundException(`Approval request not found !`);
        }

        if (approvalData.status !== ApprovalStatusEnum.PENDING) {
          throw new ConflictException(
            `Approval request is not in a pending state !`,
          );
        }

        if (params.status === ApprovalStatusEnum.APPROVED) {
          switch (approvalData.approval_type) {
            case ApprovalTypeEnum.PRODUCT_ADDITION:
              await this.processApprovedProductAddition(
                approvalData.payload as ProductInsertPayload,
                tx,
              );
              break;
            case ApprovalTypeEnum.PO_CREATION:
              await this.processApprovedPurchaseOrderCreation(
                approvalData.payload as RequestPurchaseOrderData,
                tx,
              );
              break;
            case ApprovalTypeEnum.WAREHOUSE_LOCATIONS_ADDITION:
              await this.processApprovedWarehouseLocationsAddition(
                approvalData.payload as InsertWarehouseLocationData,
                tx,
              );
              break;
            case ApprovalTypeEnum.WAREHOUSE_LOCATIONS_UPDATE:
              await this.processApprovedWarehouseLocationsUpdate(
                approvalData.payload as UpdateWarehouseLocationData,
                tx,
              );
              break;
            case ApprovalTypeEnum.UOM_PRICE_UPDATE:
              await this.uomService.updateSellingPrice(
                approvalData.payload as UomPriceSellingPriceUpdateDataPayload,
                tx,
              );
              break;
            default:
              throw new BadRequestException(
                `Unsupported approval type: ${approvalData.approval_type}`,
              );
          }
        }

        await this.approvalRepository.changeApprovalStatus({
          id: params.id,
          status: params.status,
          reviewedById: params.reviewedById,
          tx,
        });

        await this.activityLogsService.createLog({
          userId: params.reviewedById,
          aiAgent: params.aiAgent,
          description: `User changed approval status from ${approvalData.status} to ${params.status} for approval request with ID: ${params.id}`,
          operation: ActivityLogsOperationEnum.UPDATE,
          tx,
        });
      },
      {
        isolationLevel: 'read committed', // Set the isolation level to 'read committed' for this transaction
      },
    );
  }
}
