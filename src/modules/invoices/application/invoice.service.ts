import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { INVOICE_REPOSITORY_PORT } from '../domain/port/invoice.repository.port';
import type {
  InsertInvoiceData,
  InvoiceData,
  InvoiceDataWithOrderDetails,
  InvoiceRepositoryInterface,
  UpdateInvoicePaymentStatusAndMethodData,
} from '../domain/port/invoice.repository.port';
import {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';
import { PaymentStatusEnum } from '../../../enums/invoices';
import { OrderStatusEnum } from '../../../enums/orderStatus';
import { OBJECT_STORAGE_PORT } from '../../../object_storage/object.storage.port';
import type { ObjectStorageInterface } from '../../../object_storage/object.storage.port';
import { ContentTypeEnum } from '../../../enums/objectStorage';

interface RefundInvoiceDataParam {
  id: string;
  is_refunded: boolean;
  proof_object_key: string;
}

@Injectable()
export class InvoiceService {
  constructor(
    @Inject(INVOICE_REPOSITORY_PORT)
    private readonly repository: InvoiceRepositoryInterface,
    @Inject(DATABASE)
    private readonly db: typeof database,
    private readonly activityLogsService: ActivityLogsService,
    @Inject(OBJECT_STORAGE_PORT)
    private readonly objectStorage: ObjectStorageInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  public async createInvoice(
    data: InsertInvoiceData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    return this.repository.insert(data, tx);
  }

  public async changeCustomerInvoicePaymentStatusAndMethod(
    data: UpdateInvoicePaymentStatusAndMethodData,
    userId: string,
  ): Promise<void> {
    await this.db.transaction(
      async (tx) => {
        const invoiceData: InvoiceData | null = await this.repository.findById(
          data.id,
          tx,
        );

        if (!invoiceData) {
          throw new NotFoundException(`Invoice with ID ${data.id} not found.`);
        }

        if (invoiceData.payment_status === PaymentStatusEnum.PAID) {
          throw new UnprocessableEntityException(
            'Cannot change payment status and method for an invoice that is already marked as PAID.',
          );
        }

        await this.repository.updatePaymentStatusAndMethodById(data, tx);

        await this.activityLogsService.createLog({
          userId,
          aiAgent: false,
          operation: ActivityLogsOperationEnum.UPDATE,
          description: `User changed payment status and method for invoice with order ID ${data.id} to ${data.payment_status} and ${data.payment_method}`,
          tx,
        });
      },
      {
        isolationLevel: 'repeatable read',
      },
    );
  }

  public async refundCustomerInvoice(
    data: RefundInvoiceDataParam,
    userId: string,
    aiAgentFlag: boolean,
  ): Promise<void> {
    let newObjectKey: string = '';
    let isObjectSuccessfullyProcessed: boolean = false;

    try {
      const isValidProofObject: boolean | string[] =
        await this.objectStorage.isObjectValid({
          key: data.proof_object_key,
          allowedContentType: [
            ContentTypeEnum.JPEG,
            ContentTypeEnum.PNG,
            ContentTypeEnum.SVG,
          ],
        });

      if (typeof isValidProofObject !== 'boolean') {
        // If it's not a boolean, it means there are validation errors
        throw new UnprocessableEntityException(
          `Invalid proof object: ${isValidProofObject}`,
        );
      }

      newObjectKey = `invoices/refunds_proof/${data.id}`;

      await this.objectStorage.copyObject({
        sourceKey: data.proof_object_key,
        destinationKey: newObjectKey,
      });

      isObjectSuccessfullyProcessed = true;

      await this.db.transaction(
        async (tx) => {
          const invoiceData: InvoiceDataWithOrderDetails | null =
            await this.repository.findById(data.id, tx);

          if (!invoiceData) {
            throw new NotFoundException(
              `Invoice with ID ${data.id} not found.`,
            );
          }

          if (invoiceData.is_refunded) {
            throw new UnprocessableEntityException(
              'Cannot refund an invoice that is already marked as refunded.',
            );
          }

          if (invoiceData.payment_status === PaymentStatusEnum.PENDING) {
            throw new UnprocessableEntityException(
              'Cannot refund an invoice that is still marked as PENDING.',
            );
          }

          if (
            // forbid refunding an invoice if the order is COMPLETED or DELIVERED
            invoiceData.order.status === OrderStatusEnum.COMPLETED ||
            invoiceData.order.status === OrderStatusEnum.DELIVERED
          ) {
            throw new UnprocessableEntityException(
              'Cannot refund an invoice for an order that is already marked as COMPLETED and DELIVERED.',
            );
          }

          if (invoiceData.order.status !== OrderStatusEnum.CANCELLED) {
            // forbid refunding an invoice if the order is not CANCELLED
            throw new UnprocessableEntityException(
              'Cannot refund an invoice for an order that is not marked as CANCELLED.',
            );
          }

          await this.repository.markInvoiceAsRefundedById(
            data.id,
            newObjectKey,
            tx,
          );

          await this.activityLogsService.createLog({
            userId,
            aiAgent: aiAgentFlag,
            operation: ActivityLogsOperationEnum.UPDATE,
            description: `User refunded invoice with order ID ${data.id}`,
            tx,
          });
        },
        {
          isolationLevel: 'repeatable read',
        },
      );
    } catch (error: unknown) {
      if (isObjectSuccessfullyProcessed) {
        await this.objectStorage.deleteObject(newObjectKey);
      }
      throw error;
    }
  }
}
