import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PURCHASE_ORDER_REPOSITORY_PORT } from '../domain/port/purchase-order.repository.port';
import type {
  PurchaseOrderDataReturn,
  PurchaseOrderRepositoryInterface,
  PurchaseOrderDataSchema,
} from '../domain/port/purchase-order.repository.port';
import ApprovalService from '../../approvals/application/approval.service';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { UserRolesEnum } from '../../../enums/userRoles';
import {
  database,
  type DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { PurchaseOrderStatusEnum } from '../../../enums/purchaseOrder';
import ProductService from '../../products/application/product.service';
import UomService from '../../uom_metrics/application/uom.service';
import PurchaseOrderItemsService from '../../purchase_order_items/application/purchase-order-items.service';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

export type RequestPurchaseOrderData = {
  title: string;
  supplier_name: string;
  items: {
    product_id: string;
    uom_id: string;
    expected_quantity: number;
  }[];
};

export type ValidatePurchaseOrderItemsData = {
  status: PurchaseOrderStatusEnum;
  products: {
    product_id: string;
    uom_id: string;
    received_quantity: number;
  }[];
};

@Injectable()
export default class PurchaseOrderService {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
    @Inject(PURCHASE_ORDER_REPOSITORY_PORT)
    private readonly purchaseOrderRepository: PurchaseOrderRepositoryInterface,
    private readonly approvalService: ApprovalService,
    private readonly productService: ProductService,
    private readonly uomService: UomService,
    private readonly purchaseOrderItemsService: PurchaseOrderItemsService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  public async createPurchaseOrder(
    userId: string,
    purchaseOrderData: RequestPurchaseOrderData,
    aiAgent: boolean,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const productIds: string[] = purchaseOrderData.items.map(
          (item) => item.product_id,
        );

        const productsExist: boolean = await this.productService.isProductExist(
          productIds,
          tx,
        );

        if (!productsExist) {
          throw new BadRequestException(
            'One or more products do not exist or are inactive',
          );
        }

        const uomIds: string[] = purchaseOrderData.items.map(
          (item) => item.uom_id,
        );

        const uomsExist: boolean = await this.uomService.isUomExist(uomIds, tx);

        if (!uomsExist) {
          throw new BadRequestException(
            'One or more UOMs do not exist or are inactive',
          );
        }

        const updatedPurchaseOrderData: object = {
          ...purchaseOrderData,
          status: PurchaseOrderStatusEnum.OPEN,
        };

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          reviewerRole: UserRolesEnum.MANAGER,
          approvalType: ApprovalTypeEnum.PO_CREATION,
          title: purchaseOrderData.title,
          data: updatedPurchaseOrderData,
          tx,
        });

        await this.activityLogsService.createLog({
          userId,
          aiAgent,
          operation: ActivityLogsOperationEnum.CREATE,
          description: `User requested a new purchase order with title "${purchaseOrderData.title}"`,
          tx,
        });
      },
      {
        isolationLevel: 'read committed',
      },
    );
  }

  public async insertPurchaseOrder(
    purchaseOrderData: RequestPurchaseOrderData,
    tx: DatabaseTransaction,
  ): Promise<PurchaseOrderDataReturn> {
    const datePart: string = new Date()
      .toISOString()
      .slice(0, 10)
      .replaceAll('-', '');
    const poNumber: string = `PO-${datePart}-${randomUUID().slice(0, 8).toUpperCase()}`;

    return this.purchaseOrderRepository.insertPurchaseOrder(
      {
        po_number: poNumber,
        supplier_name: purchaseOrderData.supplier_name,
        status: PurchaseOrderStatusEnum.OPEN,
      },
      tx,
    );
  }

  public async updatePurchaseOrderData(
    userId: string,
    po_number: string,
    validatePurchaseOrderItemsData: ValidatePurchaseOrderItemsData,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const purchaseOrderData: PurchaseOrderDataSchema | null =
          await this.purchaseOrderRepository.findByPoNumber(po_number, tx);

        if (!purchaseOrderData) {
          throw new NotFoundException('Purchase order does not exist');
        }

        if (
          purchaseOrderData.status === PurchaseOrderStatusEnum.COMPLETED ||
          purchaseOrderData.status === PurchaseOrderStatusEnum.CANCELLED
        ) {
          throw new ConflictException(
            'Purchase order is already completed or cancelled',
          );
        }

        await this.purchaseOrderRepository.updatePurchaseOrderStatus(
          po_number,
          validatePurchaseOrderItemsData.status,
          tx,
        );

        await this.purchaseOrderItemsService.batchUpdatePurchaseOrderItems(
          purchaseOrderData.id,
          validatePurchaseOrderItemsData.products,
          tx,
        );

        await this.activityLogsService.createLog({
          userId,
          aiAgent: false,
          operation: ActivityLogsOperationEnum.UPDATE,
          description: `User updated purchase order with PO number "${po_number}" to status "${validatePurchaseOrderItemsData.status}"`,
        });
      },
      {
        isolationLevel: 'read committed',
      },
    );
  }

  public async cancelOpenedPurchaseOrder(
    poNumber: string,
    userId: string,
    aiAgent: boolean,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const purchaseOrderData: PurchaseOrderDataSchema | null =
          await this.purchaseOrderRepository.findByPoNumber(poNumber, tx);

        if (!purchaseOrderData) {
          throw new NotFoundException('Purchase order does not exist');
        }

        if (purchaseOrderData.status !== PurchaseOrderStatusEnum.OPEN) {
          throw new ConflictException(
            'Only open purchase orders can be cancelled',
          );
        }

        await this.purchaseOrderRepository.updatePurchaseOrderStatus(
          poNumber,
          PurchaseOrderStatusEnum.CANCELLED,
          tx,
        );

        await this.activityLogsService.createLog({
          userId,
          aiAgent: aiAgent,
          operation: ActivityLogsOperationEnum.DELETE,
          description: `User cancelled purchase order with PO number "${poNumber}"`,
          tx,
        });
      },
      { isolationLevel: 'read committed' },
    );
  }

  index() {
    return this.purchaseOrderRepository.index();
  }
}
