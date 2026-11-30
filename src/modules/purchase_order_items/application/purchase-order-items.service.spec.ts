import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';
import PurchaseOrderItemsService from './purchase-order-items.service';

describe('PurchaseOrderItemsService', () => {
  it('delegates index to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'item-1' }]),
    };
    const service: PurchaseOrderItemsService = new PurchaseOrderItemsService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'item-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('adds the PO ID and converts item quantities before batch insert', async () => {
    const repository: { batchInsert: TestMock } = {
      batchInsert: createMock().mockResolvedValue(undefined),
    };
    const service: PurchaseOrderItemsService = new PurchaseOrderItemsService(
      repository as never,
    );
    const tx: DatabaseTransaction = {} as DatabaseTransaction;

    await service.batchInsertPurchaseOrderItems(
      [
        {
          product_id: 'product-1',
          uom_id: 'uom-1',
          expected_quantity: '12',
        },
      ],
      'purchase-order-1',
      tx,
    );

    expect(repository.batchInsert).toHaveBeenCalledWith(
      [
        {
          po_id: 'purchase-order-1',
          product_id: 'product-1',
          uom_id: 'uom-1',
          expected_quantity: 12,
        },
      ],
      tx,
    );
  });
});
