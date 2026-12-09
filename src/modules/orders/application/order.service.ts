import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ORDER_REPOSITORY_PORT } from '../domain/port/order.repository.port';
import type {
  OrderData,
  OrderDataInsert,
  OrderDataWithRelations,
  OrderRepositoryInterface,
} from '../domain/port/order.repository.port';
import ApprovalService from '../../approvals/application/approval.service';
import UomService from '../../uom_metrics/application/uom.service';
import { UserRolesEnum } from '../../../enums/userRoles';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { OrderStatusEnum } from '../../../enums/orderStatus';
import { database } from '../../../database/config/drizzleConnection';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import type { UomDataWithProductAndStocks } from '../../uom_metrics/domain/port/uom.repository.port';
import { InvoiceStatusEnum, PaymentMethodEnum } from '../../../enums/invoices';
import { InvoiceService } from '../../invoices/application/invoice.service';
import { InventoryStockIncrementParams } from '../../inventory_stocks/domain/port/inventory-stocks.repository.port';
import { InventoryStocksService } from '../../inventory_stocks/application/inventory-stocks.service';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

export type CustomerOrderApprovalPayload = {
  recipient: string;
  payment_method: PaymentMethodEnum;
  order_date: string;
  deadline: string;
  uoms: {
    id: string;
    quantity: number;
  }[];
};

interface CustomerOrderApprovalRequest {
  title: string;
  details: CustomerOrderApprovalPayload;
}

@Injectable()
export class OrderService {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly repository: OrderRepositoryInterface,
    private readonly approvalService: ApprovalService,
    private readonly uomService: UomService,
    @Inject(DATABASE)
    private readonly db: typeof database,
    private readonly invoiceService: InvoiceService,
    private readonly inventoryStocksService: InventoryStocksService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  index() {
    return this.repository.index();
  }

  public async requestCustomerOrderApproval(
    params: CustomerOrderApprovalRequest,
    userId: string,
  ): Promise<void> {
    if (params.details.uoms.length === 0) {
      throw new BadRequestException(
        'A customer order must contain at least one UOM',
      );
    }

    const uomsArray: string[] = [];

    for (const uom of params.details.uoms) {
      if (uomsArray.includes(uom.id)) {
        throw new BadRequestException(
          `Duplicate UOM id '${uom.id}' is not allowed in the request`,
        );
      }
      uomsArray.push(uom.id);
    }

    if (params.details.order_date > params.details.deadline) {
      throw new UnprocessableEntityException(
        `Order date cannot be later than the deadline`,
      );
    }

    await this.db.transaction(
      async (tx) => {
        const uomsData: UomDataWithProductAndStocks[] =
          await this.uomService.batchFetchDataRequiredForSellingProductsSortedByExpiredDate(
            uomsArray,
            tx,
          );

        if (uomsData.length !== uomsArray.length) {
          throw new UnprocessableEntityException(
            `One or more UOM IDs do not exist in the system.`,
          );
        }

        const uomsById: Map<string, UomDataWithProductAndStocks> = new Map(
          uomsData.map((uomData) => [uomData.id, uomData]),
        );
        const quantitiesDeductedByStockId: Map<string, number> = new Map<
          string,
          number
        >();

        for (const requestedUom of params.details.uoms) {
          const uomData: UomDataWithProductAndStocks | undefined = uomsById.get(
            requestedUom.id,
          );
          const inventoryBatches:
            | {
                id: string;
                exp_date: string | null;
                inventory_stocks: {
                  id: string;
                  quantity_on_hand: number;
                  reserved_quantity: number;
                }[];
              }[]
            | null
            | undefined = uomData?.product.inventory_batches;

          if (!uomData || !inventoryBatches || inventoryBatches.length === 0) {
            throw new UnprocessableEntityException(
              `No inventory batches found for the requested product UOM ${requestedUom.id}`,
            );
          }

          let remainingQuantity: number =
            requestedUom.quantity * uomData.multiplier;

          if (!Number.isInteger(remainingQuantity) || remainingQuantity <= 0) {
            throw new BadRequestException(
              `Requested quantity for UOM ${uomData.id} must convert to a positive whole number`,
            );
          }

          for (const inventoryBatch of inventoryBatches) {
            for (const stock of inventoryBatch.inventory_stocks) {
              const alreadyDeducted: number =
                quantitiesDeductedByStockId.get(stock.id) ?? 0;
              const availableQuantity: number =
                stock.quantity_on_hand -
                stock.reserved_quantity -
                alreadyDeducted;

              if (availableQuantity <= 0) {
                continue;
              }

              const quantityToDeduct: number = Math.min(
                availableQuantity,
                remainingQuantity,
              );
              quantitiesDeductedByStockId.set(
                stock.id,
                alreadyDeducted + quantityToDeduct,
              );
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
              `Insufficient available inventory for uom  with id ${uomData.id} of product`,
            );
          }
        }

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          reviewerRole: UserRolesEnum.ACCOUNTANT,
          approvalType: ApprovalTypeEnum.SELLING_PRODUCT,
          title: params.title,
          data: params.details,
          tx,
        });
      },
      {
        isolationLevel: 'read committed',
      },
    );
  }

  public async insertOrderData(
    param: OrderDataInsert,
    tx?: DatabaseTransaction,
  ): Promise<OrderData> {
    return await this.repository.insert(param, tx);
  }

  public async updateOrderStatusByOrderNumber(
    orderNumber: string,
    status: OrderStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    await this.repository.updateOrderStatusByOrderNumber(
      orderNumber,
      status,
      tx,
    );
  }
  public async cancelCustomerOrder(
    orderNumber: string,
    userId: string,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const orderData: OrderDataWithRelations | null =
          await this.repository.findByOrderNumberWithRelations(orderNumber, tx);

        if (!orderData) {
          throw new NotFoundException(
            `Order with order number ${orderNumber} does not exist`,
          );
        }

        if (orderData.status === OrderStatusEnum.COMPLETED) {
          throw new UnprocessableEntityException(
            `Order with id ${orderNumber} has already been completed and cannot be cancelled`,
          );
        }

        if (orderData.status === OrderStatusEnum.CANCELLED) {
          throw new UnprocessableEntityException(
            `Order with id ${orderNumber} has already been cancelled`,
          );
        }

        const refundStock: InventoryStockIncrementParams[] = [];

        for (const orderedItem of orderData.ordered_items) {
          for (const allocation of orderedItem.order_item_allocations) {
            refundStock.push({
              id: allocation.inventory_stock_id,
              quantity_on_hand: allocation.quantity, // Add back the quantity to quantity_on_hand
              reserved_quantity: -allocation.quantity, // Subtract the quantity from reserved_quantity
            });
          }
        }

        await this.inventoryStocksService.batchIncrementInventoryStockQuantity(
          refundStock,
          tx,
        );

        await this.updateOrderStatusByOrderNumber(
          orderNumber,
          OrderStatusEnum.CANCELLED,
          tx,
        );

        await this.invoiceService.updateInvoiceStatusByOrderId(
          orderData.id,
          InvoiceStatusEnum.CANCELLED,
          tx,
        );

        await this.activityLogsService.createLog({
          userId: userId,
          aiAgent: false,
          operation: ActivityLogsOperationEnum.DELETE,
          description: `User cancelled order with order number '${orderNumber}'`,
          tx,
        });
      },
      { isolationLevel: 'repeatable read' },
    );
  }
}
