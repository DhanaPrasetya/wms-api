import { BadRequestException } from '@nestjs/common';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';
import { InventoryStocksService } from './inventory-stocks.service';

describe('InventoryStocksService', () => {
  const tx: DatabaseTransaction = {} as DatabaseTransaction;
  let service: InventoryStocksService;
  let db: { transaction: TestMock };
  let repository: {
    batchFetchByIds: TestMock;
    batchUpdate: TestMock;
  };
  let stockMovementService: { batchInsert: TestMock };
  let activityLogsService: { createLog: TestMock };

  beforeEach(() => {
    db = {
      transaction: createMock().mockImplementation(
        async (callback: (tx: DatabaseTransaction) => Promise<void>) =>
          callback(tx),
      ),
    };
    repository = {
      batchFetchByIds: createMock(),
      batchUpdate: createMock().mockResolvedValue([]),
    };
    stockMovementService = { batchInsert: createMock().mockResolvedValue(undefined) };
    activityLogsService = { createLog: createMock().mockResolvedValue(undefined) };

    service = new InventoryStocksService(
      repository as never,
      db as never,
      activityLogsService as never,
      stockMovementService as never,
    );
  });

  it('updates the requested stock quantities by ID, regardless of fetch order', async () => {
    const targetStock = {
      id: 'target',
      location_id: 'target-location',
      batch_id: 'batch',
      quantity_on_hand: 10,
      reserved_quantity: 0,
      created_at: new Date(),
      updated_at: null,
    };
    const firstSourceStock = {
      ...targetStock,
      id: 'source-1',
      location_id: 'location-1',
      quantity_on_hand: 6,
    };
    const secondSourceStock = {
      ...targetStock,
      id: 'source-2',
      location_id: 'location-2',
      quantity_on_hand: 9,
    };
    repository.batchFetchByIds.mockResolvedValue([
      targetStock,
      secondSourceStock,
      firstSourceStock,
    ]);

    await service.mergeStockData(
      [
        { inventory_stock_id: 'source-1', quantity_on_hand_to_merge: 2 },
        { inventory_stock_id: 'source-2', quantity_on_hand_to_merge: 4 },
      ],
      'target',
      'user-1',
    );

    expect(repository.batchUpdate).toHaveBeenCalledWith(
      [
        { ...targetStock, quantity_on_hand: 16 },
        { ...firstSourceStock, quantity_on_hand: 4 },
        { ...secondSourceStock, quantity_on_hand: 5 },
      ],
      tx,
    );
    expect(stockMovementService.batchInsert).toHaveBeenCalledWith(
      [
        {
          batch_id: 'batch',
          from_location_id: 'location-1',
          to_location_id: 'target-location',
          quantity: 2,
          movement_type: 'MERGE',
        },
        {
          batch_id: 'batch',
          from_location_id: 'location-2',
          to_location_id: 'target-location',
          quantity: 4,
          movement_type: 'MERGE',
        },
      ],
      tx,
    );
  });

  it('rejects duplicate source stock IDs before starting a transaction', async () => {
    await expect(
      service.mergeStockData(
        [
          { inventory_stock_id: 'source-1', quantity_on_hand_to_merge: 1 },
          { inventory_stock_id: 'source-1', quantity_on_hand_to_merge: 1 },
        ],
        'target',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(db.transaction).not.toHaveBeenCalled();
  });
});
