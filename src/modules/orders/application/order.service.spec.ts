import { UnprocessableEntityException } from '@nestjs/common';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import type { UomDataWithProductAndStocks } from '../../uom_metrics/domain/port/uom.repository.port';
import { PaymentMethodEnum } from '../../../enums/invoices';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';
import { OrderService } from './order.service';

describe('OrderService', () => {
  const tx: DatabaseTransaction = {} as DatabaseTransaction;
  const stock = {
    id: 'stock-1',
    quantity_on_hand: 8,
    reserved_quantity: 1,
  };

  let service: OrderService;
  let db: { transaction: TestMock };
  let approvalService: { createApprovalRequest: TestMock };
  let uomService: {
    batchFetchDataRequiredForSellingProductsSortedByExpiredDate: TestMock;
  };

  const makeUom = (
    id: string,
    multiplier: number,
    inventoryStocks = [stock],
    laterBatches: NonNullable<
      UomDataWithProductAndStocks['product']['inventory_batches']
    > = [],
  ): UomDataWithProductAndStocks => ({
    id,
    barcode: `${id}-barcode`,
    barcode_type: 'CODE128',
    uom_name: 'each',
    multiplier,
    selling_price: 10,
    metric_name: 'unit',
    is_base_uom: true,
    product: {
      id: 'product-1',
      name: 'Product One',
      inventory_batches: [
        {
          id: 'batch-1',
          exp_date: '2026-12-20',
          inventory_stocks: inventoryStocks,
        },
        ...laterBatches,
      ],
    },
  });

  const makeRequest = (uoms: { id: string; quantity: number }[]) => ({
    title: 'Customer order',
    details: {
      recipient: 'Customer',
      payment_method: PaymentMethodEnum.CASH,
      order_date: '2026-12-09',
      deadline: '2026-12-10',
      uoms,
    },
  });

  beforeEach(() => {
    db = {
      transaction: createMock().mockImplementation(
        async (callback: (tx: DatabaseTransaction) => Promise<void>) =>
          callback(tx),
      ),
    };
    approvalService = {
      createApprovalRequest: createMock().mockResolvedValue(undefined),
    };
    uomService = {
      batchFetchDataRequiredForSellingProductsSortedByExpiredDate:
        createMock().mockResolvedValue([makeUom('uom-1', 3)]),
    };
    service = new OrderService(
      {} as never,
      approvalService as never,
      uomService as never,
      db as never,
    );
  });

  it('checks available inventory after converting the requested UOM quantity', async () => {
    await service.requestCustomerOrderApproval(
      makeRequest([{ id: 'uom-1', quantity: 2 }]),
      'user-1',
    );

    expect(approvalService.createApprovalRequest).toHaveBeenCalledTimes(1);
  });

  it('rejects a request when available inventory is insufficient', async () => {
    await expect(
      service.requestCustomerOrderApproval(
        makeRequest([{ id: 'uom-1', quantity: 3 }]),
        'user-1',
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('counts shared stock only once across requested UOMs', async () => {
    uomService.batchFetchDataRequiredForSellingProductsSortedByExpiredDate.mockResolvedValue(
      [makeUom('uom-1', 1), makeUom('uom-2', 1)],
    );

    await expect(
      service.requestCustomerOrderApproval(
        makeRequest([
          { id: 'uom-1', quantity: 4 },
          { id: 'uom-2', quantity: 4 },
        ]),
        'user-1',
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('checks available inventory across batches in expiry order', async () => {
    uomService.batchFetchDataRequiredForSellingProductsSortedByExpiredDate.mockResolvedValue(
      [
        makeUom(
          'uom-1',
          1,
          [
            {
              id: 'earliest-stock',
              quantity_on_hand: 2,
              reserved_quantity: 0,
            },
          ],
          [
            {
              id: 'later-batch',
              exp_date: '2027-01-20',
              inventory_stocks: [
                {
                  id: 'later-stock',
                  quantity_on_hand: 5,
                  reserved_quantity: 2,
                },
              ],
            },
          ],
        ),
      ],
    );

    await service.requestCustomerOrderApproval(
      makeRequest([{ id: 'uom-1', quantity: 4 }]),
      'user-1',
    );

    expect(approvalService.createApprovalRequest).toHaveBeenCalledTimes(1);
  });
});
