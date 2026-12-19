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
import { InventoryBatchesService } from '../../inventory_batches/application/inventory-batches.service';
import { InventoryBatchData } from '../../inventory_batches/domain/port/inventory-batches.repository.port';
import { InventoryStocksService } from '../../inventory_stocks/application/inventory-stocks.service';
import type { InventoryStockData } from '../../inventory_stocks/domain/port/inventory-stocks.repository.port';
import { WarehouseLocationsService } from '../../warehouse_locations/application/warehouse-locations.service';
import { WarehouseLocationData } from '../../warehouse_locations/domain/port/warehouse-locations.repository.port';
import { UomData } from '../../uom_metrics/domain/port/uom.repository.port';
import { StockMovementsService } from '../../stock_movements/application/stock-movements.service';
import { StockMovementTypeEnum } from '../../../enums/stockMovement';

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
    exp_date: string;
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
    private readonly inventoryBatchesService: InventoryBatchesService,
    private readonly inventoryStocksService: InventoryStocksService,
    private readonly warehouseLocationsService: WarehouseLocationsService,
    private readonly StockMovementsService: StockMovementsService,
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
          reviewerRole: UserRolesEnum.DIRECTOR,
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

  public async validatePurchaseOrderProducts(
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

        await this.purchaseOrderItemsService.batchIncrementPurchaseOrderItems(
          purchaseOrderData.id,
          validatePurchaseOrderItemsData.products,
          tx,
        );

        const receivedProducts: ValidatePurchaseOrderItemsData['products'] =
          validatePurchaseOrderItemsData.products;
        const productIds: string[] = receivedProducts.map(
          (product) => product.product_id,
        );

        if (new Set(productIds).size !== productIds.length) {
          throw new BadRequestException(
            'Only one inventory batch per product can be received for a purchase order',
          );
        }

        const defaultDockLocationData: WarehouseLocationData = // refactor
          await this.warehouseLocationsService.findByLocationCode(
            'A-1 Dock',
            tx,
          );
        const uomIds: string[] = receivedProducts.map(
          (product) => product.uom_id,
        );
        const uomsData: UomData[] = await this.uomService.batchFetchUomData(
          uomIds,
          tx,
        );

        if (uomsData.length !== uomIds.length) {
          throw new BadRequestException(
            'One or more UOMs do not exist or are inactive',
          );
        }

        const uomsById: Map<string, UomData> = new Map(
          uomsData.map((uom) => [uom.id, uom]),
        );
        let receivedBatches: InventoryBatchData[] = [];

        if (purchaseOrderData.status === PurchaseOrderStatusEnum.OPEN) {
          // case for fully received purchase orders from open status
          receivedBatches = await this.inventoryBatchesService.batchInsert(
            receivedProducts.map((product) => ({
              po_id: purchaseOrderData.id,
              product_id: product.product_id,
              exp_date: product.exp_date,
            })),
            tx,
          );

          if (receivedBatches.length !== receivedProducts.length) {
            throw new Error(
              'Inserted inventory batch count does not match received products',
            );
          }

          await this.inventoryStocksService.batchInsert(
            receivedBatches.map((batch) => {
              const receivedProduct:
                ValidatePurchaseOrderItemsData['products'][0] | undefined =
                receivedProducts.find(
                  (product) => product.product_id === batch.product_id,
                );
              const uomData: UomData | undefined = receivedProduct
                ? uomsById.get(receivedProduct.uom_id)
                : undefined;

              if (!receivedProduct || !uomData) {
                throw new BadRequestException(
                  `Received product or UOM not found for inventory batch ${batch.id}`,
                );
              }

              return {
                location_id: defaultDockLocationData.id,
                batch_id: batch.id,
                quantity_on_hand:
                  receivedProduct.received_quantity * uomData.multiplier,
                reserved_quantity: 0,
              };
            }),
            tx,
          );
        } else if (
          purchaseOrderData.status ===
          PurchaseOrderStatusEnum.PARTIALLY_RECEIVED // case for previously partially received purchase orders
        ) {
          const existingBatches: InventoryBatchData[] =
            await this.inventoryBatchesService.batchFetchByPoIds(
              [purchaseOrderData.id],
              tx,
            );
          const batchesToUpdate: InventoryBatchData[] = [];
          const productsNeedingBatches: ValidatePurchaseOrderItemsData['products'] =
            [];

          for (const receivedProduct of receivedProducts) {
            const existingBatch: InventoryBatchData | undefined =
              existingBatches.find(
                (batch) =>
                  batch.product_id === receivedProduct.product_id &&
                  batch.exp_date === receivedProduct.exp_date,
              );

            if (existingBatch) {
              batchesToUpdate.push(existingBatch);
            } else {
              productsNeedingBatches.push(receivedProduct);
            }
          }

          const updatedBatches: InventoryBatchData[] =
            batchesToUpdate.length > 0
              ? await this.inventoryBatchesService.batchUpdate(
                  batchesToUpdate.map((batch) => ({
                    id: batch.id,
                    updated_at: new Date(),
                  })),
                  tx,
                )
              : [];
          const insertedBatches: InventoryBatchData[] =
            productsNeedingBatches.length > 0
              ? await this.inventoryBatchesService.batchInsert(
                  productsNeedingBatches.map((product) => ({
                    po_id: purchaseOrderData.id,
                    product_id: product.product_id,
                    exp_date: product.exp_date,
                  })),
                  tx,
                )
              : [];

          receivedBatches = [...updatedBatches, ...insertedBatches];
          if (receivedBatches.length !== receivedProducts.length) {
            throw new Error(
              'Resolved inventory batch count does not match received products',
            );
          }

          const existingStockBatchIds: string[] = updatedBatches.map(
            (batch) => batch.id,
          );
          let existingStocks: InventoryStockData[] = [];
          if (existingStockBatchIds.length > 0) {
            existingStocks =
              await this.inventoryStocksService.batchFindByBatchIdsAtLocation(
                existingStockBatchIds,
                defaultDockLocationData.id,
                tx,
              );
            const stockIdByBatchId: Map<string, string> = new Map(
              existingStocks.map((stock) => [stock.batch_id, stock.id]),
            );

            const batchesWithExistingStock: InventoryBatchData[] =
              updatedBatches.filter((batch) => stockIdByBatchId.has(batch.id));
            if (batchesWithExistingStock.length > 0) {
              await this.inventoryStocksService.batchIncrementInventoryStockQuantity(
                batchesWithExistingStock.map((batch) => {
                  const receivedProduct:
                    ValidatePurchaseOrderItemsData['products'][0] | undefined =
                    receivedProducts.find(
                      (product) => product.product_id === batch.product_id,
                    );
                  const uomData: UomData | undefined = receivedProduct
                    ? uomsById.get(receivedProduct.uom_id)
                    : undefined;
                  const stockId: string | undefined = stockIdByBatchId.get(
                    batch.id,
                  );

                  if (!receivedProduct || !uomData || !stockId) {
                    throw new BadRequestException(
                      `Received stock or UOM not found for inventory batch ${batch.id}`,
                    );
                  }

                  return {
                    id: stockId,
                    quantity_on_hand:
                      receivedProduct.received_quantity * uomData.multiplier,
                  };
                }),
                tx,
              );
            }
          }

          const batchIdsWithExistingStock: Set<string> = new Set(
            existingStocks.map((stock) => stock.batch_id),
          );
          const batchesNeedingStock: InventoryBatchData[] = [
            ...insertedBatches,
            ...updatedBatches.filter(
              (batch) => !batchIdsWithExistingStock.has(batch.id),
            ),
          ];
          if (batchesNeedingStock.length > 0) {
            await this.inventoryStocksService.batchInsert(
              batchesNeedingStock.map((batch) => {
                const receivedProduct:
                  ValidatePurchaseOrderItemsData['products'][0] | undefined =
                  receivedProducts.find(
                    (product) => product.product_id === batch.product_id,
                  );
                const uomData: UomData | undefined = receivedProduct
                  ? uomsById.get(receivedProduct.uom_id)
                  : undefined;

                if (!receivedProduct || !uomData) {
                  throw new BadRequestException(
                    `Received product or UOM not found for inventory batch ${batch.id}`,
                  );
                }

                return {
                  location_id: defaultDockLocationData.id,
                  batch_id: batch.id,
                  quantity_on_hand:
                    receivedProduct.received_quantity * uomData.multiplier,
                  reserved_quantity: 0,
                };
              }),
              tx,
            );
          }
        }

        if (receivedBatches.length > 0) {
          await this.StockMovementsService.batchInsert(
            receivedBatches.map((batch) => {
              const receivedProduct:
                ValidatePurchaseOrderItemsData['products'][0] | undefined =
                receivedProducts.find(
                  (product) => product.product_id === batch.product_id,
                );
              const uomData: UomData | undefined = receivedProduct
                ? uomsById.get(receivedProduct.uom_id)
                : undefined;

              if (!receivedProduct || !uomData) {
                throw new BadRequestException(
                  `Received product or UOM not found for inventory batch ${batch.id}`,
                );
              }

              return {
                batch_id: batch.id,
                from_location_id: null,
                to_location_id: defaultDockLocationData.id,
                quantity:
                  receivedProduct.received_quantity * uomData.multiplier,
                movement_type: StockMovementTypeEnum.RECEIVE,
              };
            }),
            tx,
          );
        }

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
