import { createMock, type TestMock } from '../../test/helpers/jest-mock';
import { ActivityLogsService } from './activity_logs/application/activity-logs.service';
import { InventoryBatchesService } from './inventory_batches/application/inventory-batches.service';
import { InventoryStocksService } from './inventory_stocks/application/inventory-stocks.service';
import { InvoiceService } from './invoices/application/invoice.service';
import { OrderedItemsService } from './ordered_items/application/ordered-items.service';
import { OrderService } from './orders/application/order.service';
import { StockMovementsService } from './stock_movements/application/stock-movements.service';
import { WarehouseLocationsService } from './warehouse_locations/application/warehouse-locations.service';

describe('repository-delegating services', () => {
  it('ActivityLogsService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'log-1' }]),
    };
    const service: ActivityLogsService = new ActivityLogsService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'log-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('InventoryBatchesService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'batch-1' }]),
    };
    const service: InventoryBatchesService = new InventoryBatchesService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'batch-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('InventoryStocksService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'stock-1' }]),
    };
    const service: InventoryStocksService = new InventoryStocksService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'stock-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('InvoiceService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'invoice-1' }]),
    };
    const service: InvoiceService = new InvoiceService(repository as never);

    await expect(service.index()).resolves.toEqual([{ id: 'invoice-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('OrderedItemsService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'item-1' }]),
    };
    const service: OrderedItemsService = new OrderedItemsService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'item-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('OrderService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'order-1' }]),
    };
    const service: OrderService = new OrderService(repository as never);

    await expect(service.index()).resolves.toEqual([{ id: 'order-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('StockMovementsService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'movement-1' }]),
    };
    const service: StockMovementsService = new StockMovementsService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'movement-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });

  it('WarehouseLocationsService.index delegates to its repository', async () => {
    const repository: { index: TestMock } = {
      index: createMock().mockResolvedValue([{ id: 'location-1' }]),
    };
    const service: WarehouseLocationsService = new WarehouseLocationsService(
      repository as never,
    );

    await expect(service.index()).resolves.toEqual([{ id: 'location-1' }]);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });
});
