import {
  BadRequestException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ORDER_REPOSITORY_PORT } from '../domain/port/order.repository.port';
import type {
  OrderData,
  OrderRepositoryInterface,
} from '../domain/port/order.repository.port';
import ApprovalService from '../../approvals/application/approval.service';
import UomService from '../../uom_metrics/application/uom.service';
import { UserRolesEnum } from '../../../enums/userRoles';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { OrderStatusEnum } from '../../../enums/orderStatus';
import {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { UomDataWithProductAndStocks } from '../../uom_metrics/domain/port/uom.repository.port';
import { PaymentMethodEnum } from '../../../enums/invoices';

// export type CustomerOrderApprovalPayload = {
//   id: string;
//   quantity: number;
// }[];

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
  ) {}

  index() {
    return this.repository.index();
  }

  public async requestCustomerOrderApproval(
    params: CustomerOrderApprovalRequest,
    userId: string,
  ): Promise<void> {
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
          await this.uomService.batchFetchDataRequiredForSellingProducts(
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
          const inventoryBatch:
            | {
                id: string;
                exp_date: Date | null;
                inventory_stocks: {
                  id: string;
                  quantity_on_hand: number;
                  reserved_quantity: number;
                }[];
              }
            | null
            | undefined = uomData?.product.inventory_batches;

          if (!uomData || !inventoryBatch) {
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
    status: OrderStatusEnum,
    tx?: DatabaseTransaction,
  ): Promise<OrderData> {
    const orderData: OrderData = await this.repository.insert(status, tx);
    return orderData;
  }
}
