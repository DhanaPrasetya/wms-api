import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PURCHASE_ORDER_REPOSITORY_PORT } from '../domain/port/purchase-order.repository.port';
import type {
  PurchaseOrderDataReturn,
  PurchaseOrderRepositoryInterface,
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

export type RequestPurchaseOrderData = {
  title: string;
  supplier_name: string;
  items: {
    product_id: string;
    uom_id: string;
    expected_quantity: string;
  }[];
};

@Injectable()
export default class PurchaseOrderService {
  constructor(
    @Inject(DATABASE)
    private readonly db: typeof database,
    @Inject(PURCHASE_ORDER_REPOSITORY_PORT)
    private readonly repository: PurchaseOrderRepositoryInterface,
    private readonly approvalService: ApprovalService,
    private readonly productService: ProductService,
    private readonly uomService: UomService,
  ) {}

  public async createPurchaseOrder(
    userId: string,
    purchaseOrderData: RequestPurchaseOrderData,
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
      },
      {
        isolationLevel: 'serializable',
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

    return this.repository.insertPurchaseOrder(
      {
        po_number: poNumber,
        supplier_name: purchaseOrderData.supplier_name,
        status: PurchaseOrderStatusEnum.OPEN,
      },
      tx,
    );
  }

  index() {
    return this.repository.index();
  }
}
