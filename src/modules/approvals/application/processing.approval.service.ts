import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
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
import {
  UomDataWithProductAndStocks,
  UomInsertData,
  UomPriceSellingPriceUpdateDataPayload,
} from '../../uom_metrics/domain/port/uom.repository.port';
import {
  CustomerOrderApprovalPayload,
  OrderService,
} from '../../orders/application/order.service';
import { OrderData } from '../../orders/domain/port/order.repository.port';
import { OrderedItemsService } from '../../ordered_items/application/ordered-items.service';
import type {
  InsertOrderedItemData,
  OrderedItemData,
} from '../../ordered_items/domain/port/ordered-items.repository.port';
import { InventoryStocksService } from '../../inventory_stocks/application/inventory-stocks.service';
import type { InventoryStockIncrementParams } from '../../inventory_stocks/domain/port/inventory-stocks.repository.port';
import { InvoiceService } from '../../invoices/application/invoice.service';
import { PaymentStatusEnum } from '../../../enums/invoices';
import { OrderStatusEnum } from '../../../enums/orderStatus';
import OrderItemAllocationService from '../../order_item_allocations/application/order-item-allocation.service';
import type { OrderItemAllocationInsertData } from '../../order_item_allocations/domain/port/order-item-allocation.repository.port';
import { randomUUID } from 'crypto';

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
    private readonly orderService: OrderService,
    private readonly orderedItemsService: OrderedItemsService,
    private readonly inventoryStocksService: InventoryStocksService,
    private readonly invoiceService: InvoiceService,
    private readonly orderItemAllocationService: OrderItemAllocationService,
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

    const uomInsertData: UomInsertData[] = payload.products.flatMap(
      (product, index) =>
        product.uom_metrics.map((uom) => ({
          product_id: returnedProductData[index].id,
          barcode: uom.barcode,
          barcode_type: uom.barcode_type,
          uom_name: uom.uom_name,
          multiplier: uom.multiplier,
          metric_name: uom.metric_name,
          is_base_uom: uom.is_base_uom,
        })),
    );

    await this.uomService.insertMultipleUoms(uomInsertData, tx);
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

  private async processApprovedSellingProduct(
    payload: CustomerOrderApprovalPayload,
    tx: DatabaseTransaction,
  ): Promise<void> {
    if (payload.uoms.length === 0) {
      throw new BadRequestException(
        'An approved customer order must contain at least one UOM',
      );
    }

    const uomIds: string[] = payload.uoms.map((uom) => uom.id);
    const uomsDataWithProduct: UomDataWithProductAndStocks[] =
      await this.uomService.batchFetchDataRequiredForSellingProductsSortedByExpiredDate(
        uomIds,
        tx,
      );

    if (uomsDataWithProduct.length !== uomIds.length) {
      throw new UnprocessableEntityException(
        'One or more UOMs in the approved order no longer exist',
      );
    }

    const uomsById: Map<string, UomDataWithProductAndStocks> = new Map(
      uomsDataWithProduct.map((uomData) => [uomData.id, uomData]),
    );
    const stockIncrementsById: Map<string, InventoryStockIncrementParams> =
      new Map<string, InventoryStockIncrementParams>();
    const orderedItemsToInsert: Omit<InsertOrderedItemData, 'order_id'>[] = [];
    const allocationsByOrderedItem: {
      inventory_stock_id: string;
      quantity: number;
    }[][] = [];

    for (const requestedUom of payload.uoms) {
      const uomData: UomDataWithProductAndStocks | undefined = uomsById.get(
        requestedUom.id,
      );

      if (!uomData) {
        throw new UnprocessableEntityException(
          `UOM ${requestedUom.id} was not found`,
        );
      }

      if (uomData.selling_price === null) {
        throw new UnprocessableEntityException(
          `UOM ${uomData.id} has no selling price configured`,
        );
      }

      const inventoryBatches: NonNullable<
        UomDataWithProductAndStocks['product']['inventory_batches']
      > | null = uomData.product.inventory_batches;

      if (!inventoryBatches || inventoryBatches.length === 0) {
        throw new UnprocessableEntityException(
          `No inventory batches found for the requested product UOM ${uomData.id}`,
        );
      }

      let remainingQuantity: number =
        requestedUom.quantity * uomData.multiplier;

      if (!Number.isInteger(remainingQuantity) || remainingQuantity <= 0) {
        throw new BadRequestException(
          `Requested quantity for UOM ${uomData.id} must convert to a positive whole number`,
        );
      }

      const allocationsForOrderedItem: {
        inventory_stock_id: string;
        quantity: number;
      }[] = [];

      for (const inventoryBatch of inventoryBatches) {
        for (const stock of inventoryBatch.inventory_stocks) {
          const existingIncrement: InventoryStockIncrementParams | undefined =
            stockIncrementsById.get(stock.id);
          const currentQuantity: number =
            stock.quantity_on_hand + (existingIncrement?.quantity_on_hand ?? 0);
          const availableQuantity: number =
            currentQuantity - stock.reserved_quantity;

          if (availableQuantity <= 0) {
            continue;
          }

          const quantityToDeduct: number = Math.min(
            availableQuantity,
            remainingQuantity,
          );

          stockIncrementsById.set(stock.id, {
            id: stock.id,
            quantity_on_hand:
              (existingIncrement?.quantity_on_hand ?? 0) - quantityToDeduct,
            reserved_quantity:
              (existingIncrement?.reserved_quantity ?? 0) + quantityToDeduct,
          });
          allocationsForOrderedItem.push({
            inventory_stock_id: stock.id,
            quantity: quantityToDeduct,
          });
          remainingQuantity -= quantityToDeduct;

          if (remainingQuantity === 0) {
            break;
          }
        }

        if (remainingQuantity === 0) {
          break;
        }
      }

      if (remainingQuantity > 0) {
        throw new UnprocessableEntityException(
          `Insufficient available inventory for product ${uomData.product.id}`,
        );
      }

      orderedItemsToInsert.push({
        product_id: uomData.product.id,
        quantity: requestedUom.quantity,
        price_per_quantity: uomData.selling_price,
        total_price: uomData.selling_price * requestedUom.quantity,
      });
      allocationsByOrderedItem.push(allocationsForOrderedItem);
    }

    const datePart: string = new Date()
      .toISOString()
      .slice(0, 10)
      .replaceAll('-', '');
    const orderNumber: string = `ORDER-${datePart}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const orderData: OrderData = await this.orderService.insertOrderData(
      {
        status: OrderStatusEnum.PREPARED,
        order_number: orderNumber,
      },
      tx,
    );

    await this.invoiceService.createInvoice(
      {
        order_id: orderData.id,
        recipient: payload.recipient,
        total_amount: orderedItemsToInsert
          .reduce((sum, item) => sum + item.total_price, 0)
          .toString(),
        payment_status: PaymentStatusEnum.PENDING,
        payment_method: payload.payment_method,
        payment_proof: null,
        deadline: payload.deadline,
        order_date: payload.order_date,
        is_refunded: false,
      },
      tx,
    );

    const insertedOrderedItems: Pick<OrderedItemData, 'id'>[] =
      await this.orderedItemsService.batchInsert(
        orderedItemsToInsert.map((item) => ({
          ...item,
          order_id: orderData.id,
        })),
        tx,
      );

    if (insertedOrderedItems.length !== allocationsByOrderedItem.length) {
      throw new Error(
        'Inserted ordered item count does not match order payload',
      );
    }

    const allocationsToInsert: OrderItemAllocationInsertData[] =
      allocationsByOrderedItem.flatMap((allocations, index) =>
        allocations.map((allocation) => ({
          ...allocation,
          ordered_item_id: insertedOrderedItems[index].id,
        })),
      );

    await this.orderItemAllocationService.batchInsert(allocationsToInsert, tx);

    await this.inventoryStocksService.batchIncrementInventoryStockQuantity(
      [...stockIncrementsById.values()],
      tx,
    );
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
            case ApprovalTypeEnum.SELLING_PRODUCT:
              await this.processApprovedSellingProduct(
                approvalData.payload as CustomerOrderApprovalPayload,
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
        isolationLevel: 'repeatable read', // Set the isolation level to 'repeatable read' for this transaction
      },
    );
  }
}
