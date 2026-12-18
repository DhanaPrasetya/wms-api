import {
  BadRequestException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { INVENTORY_STOCKS_REPOSITORY_PORT } from '../domain/port/inventory-stocks.repository.port';
import type {
  InventoryStockInsertParams,
  InventoryStocksRepositoryInterface,
  InventoryStockIncrementParams,
  InventoryStockData,
  InventoryStockBatchUpdateParams,
} from '../domain/port/inventory-stocks.repository.port';
import {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';
import { StockMovementsService } from '../../stock_movements/application/stock-movements.service';
import { StockMovementTypeEnum } from '../../../enums/stockMovement';

@Injectable()
export class InventoryStocksService {
  constructor(
    @Inject(INVENTORY_STOCKS_REPOSITORY_PORT)
    private readonly repository: InventoryStocksRepositoryInterface,
    @Inject(DATABASE)
    private readonly db: typeof database,
    private readonly activityLogsService: ActivityLogsService,
    private readonly stockMovementService: StockMovementsService,
  ) {}

  index() {
    return this.repository.index();
  }

  batchInsert(data: InventoryStockInsertParams[], tx?: DatabaseTransaction) {
    return this.repository.batchInsert(data, tx);
  }

  batchIncrementInventoryStockQuantity(
    data: InventoryStockIncrementParams[],
    tx?: DatabaseTransaction,
  ) {
    return this.repository.batchIncrementInventoryStockQuantity(data, tx);
  }

  batchFindByBatchIdsAtLocation(
    batchIds: string[],
    locationId: string,
    tx?: DatabaseTransaction,
  ) {
    return this.repository.batchFindByBatchIdsAtLocation(
      batchIds,
      locationId,
      tx,
    );
  }

  async mergeInventoryStock(
    inventoryStocksToMerge: {
      inventory_stock_id: string;
      quantity_on_hand_to_merge: number;
    }[],
    targetInventoryStockId: string,
    userId: string,
  ): Promise<void> {
    if (inventoryStocksToMerge.length === 0) {
      throw new BadRequestException(
        'At least one inventory stock is required to merge',
      );
    }

    const inventoryStockIds: Set<string> = new Set([targetInventoryStockId]);

    for (const stockToMerge of inventoryStocksToMerge) {
      if (inventoryStockIds.has(stockToMerge.inventory_stock_id)) {
        throw new BadRequestException(
          `Inventory stock ID ${stockToMerge.inventory_stock_id} cannot be merged more than once or into itself`,
        );
      }

      inventoryStockIds.add(stockToMerge.inventory_stock_id);
    }

    const inventoryStockIdArray: string[] = [...inventoryStockIds];

    await this.db.transaction(
      async (tx) => {
        const fetchedInventoryStocksData: InventoryStockData[] =
          await this.repository.batchFetchByIds(inventoryStockIdArray, tx);
        const inventoryStocksById: Map<string, InventoryStockData> = new Map(
          fetchedInventoryStocksData.map((stock) => [stock.id, stock]),
        );

        const targetInventoryStock: InventoryStockData | undefined =
          inventoryStocksById.get(targetInventoryStockId);

        if (!targetInventoryStock) {
          throw new UnprocessableEntityException(
            `Target inventory stock with ID ${targetInventoryStockId} not found`,
          );
        }

        const inventoryStocksToUpdate: InventoryStockData[] = [
          targetInventoryStock,
        ];

        for (const stockToMerge of inventoryStocksToMerge) {
          const fetchedInventoryStock: InventoryStockData | undefined =
            inventoryStocksById.get(stockToMerge.inventory_stock_id);

          if (!fetchedInventoryStock) {
            throw new UnprocessableEntityException(
              `Inventory stock ${stockToMerge.inventory_stock_id} not found`,
            );
          }

          if (
            fetchedInventoryStock.batch_id !== targetInventoryStock.batch_id
          ) {
            throw new UnprocessableEntityException(
              `Inventory stock ${fetchedInventoryStock.id} has a different batch ID than the target inventory stock`,
            );
          }

          if (
            fetchedInventoryStock.quantity_on_hand -
              fetchedInventoryStock.reserved_quantity <
            stockToMerge.quantity_on_hand_to_merge
          ) {
            throw new UnprocessableEntityException(
              `Inventory stock ${fetchedInventoryStock.id} does not have enough unreserved quantity to merge`,
            );
          }

          targetInventoryStock.quantity_on_hand +=
            stockToMerge.quantity_on_hand_to_merge;
          fetchedInventoryStock.quantity_on_hand -=
            stockToMerge.quantity_on_hand_to_merge;
          inventoryStocksToUpdate.push(fetchedInventoryStock);
        }

        await this.repository.batchUpdate(inventoryStocksToUpdate, tx);

        await this.stockMovementService.batchInsert(
          inventoryStocksToMerge.map((stockToMerge) => {
            const sourceStock: InventoryStockData | undefined =
              inventoryStocksById.get(stockToMerge.inventory_stock_id);

            if (!sourceStock) {
              throw new UnprocessableEntityException(
                `Inventory stock ${stockToMerge.inventory_stock_id} not found`,
              );
            }

            return {
              batch_id: targetInventoryStock.batch_id,
              from_location_id: sourceStock.location_id,
              to_location_id: targetInventoryStock.location_id,
              quantity: stockToMerge.quantity_on_hand_to_merge,
              movement_type: StockMovementTypeEnum.MERGE,
            };
          }),
          tx,
        );

        await this.activityLogsService.createLog({
          userId,
          operation: ActivityLogsOperationEnum.UPDATE,
          aiAgent: false,
          description: `User merged inventory stocks with IDs ${inventoryStocksToMerge
            .map((s) => s.inventory_stock_id)
            .join(
              ', ',
            )} into target inventory stock with ID ${targetInventoryStockId}`,
          tx,
        });
      },
      {
        isolationLevel: 'repeatable read',
      },
    );
  }

  moveInventoryStock(
    moveInventoryStockData: {
      inventory_stock_id: string;
      to_location_id: string;
    }[],
    userId: string,
  ): Promise<void> {
    if (moveInventoryStockData.length === 0) {
      throw new BadRequestException(
        'At least one inventory stock is required to move',
      );
    }

    const inventoryStockIds: Set<string> = new Set();
    for (const stock of moveInventoryStockData) {
      if (inventoryStockIds.has(stock.inventory_stock_id)) {
        throw new BadRequestException(
          `Duplicate inventory stock ID ${stock.inventory_stock_id} is not allowed`,
        );
      }

      inventoryStockIds.add(stock.inventory_stock_id);
    }

    return this.db.transaction(
      async (tx) => {
        const fetchedInventoryStocks: InventoryStockData[] =
          await this.repository.batchFetchByIds([...inventoryStockIds], tx);
        const inventoryStocksById: Map<string, InventoryStockData> = new Map(
          fetchedInventoryStocks.map((stock) => [stock.id, stock]),
        );

        for (const stock of moveInventoryStockData) {
          const currentStock: InventoryStockData | undefined =
            inventoryStocksById.get(stock.inventory_stock_id);

          if (!currentStock) {
            throw new UnprocessableEntityException(
              `Inventory stock ${stock.inventory_stock_id} not found`,
            );
          }

          if (currentStock.location_id === stock.to_location_id) {
            throw new UnprocessableEntityException(
              `Inventory stock ${stock.inventory_stock_id} is already at location ${stock.to_location_id}`,
            );
          }
        }

        const inventoryStockToUpdate: InventoryStockBatchUpdateParams[] =
          moveInventoryStockData.map((stock) => ({
            id: stock.inventory_stock_id,
            location_id: stock.to_location_id,
          }));

        await this.repository.batchUpdate(inventoryStockToUpdate, tx);

        await this.stockMovementService.batchInsert(
          moveInventoryStockData.map((stock) => {
            const currentStock: InventoryStockData | undefined =
              inventoryStocksById.get(stock.inventory_stock_id);

            if (!currentStock) {
              throw new UnprocessableEntityException(
                `Inventory stock ${stock.inventory_stock_id} not found`,
              );
            }

            return {
              batch_id: currentStock.batch_id,
              from_location_id: currentStock.location_id,
              to_location_id: stock.to_location_id,
              quantity: currentStock.quantity_on_hand,
              movement_type: StockMovementTypeEnum.TRANSFER,
            };
          }),
          tx,
        );

        await this.activityLogsService.createLog({
          userId,
          operation: ActivityLogsOperationEnum.UPDATE,
          aiAgent: false,
          description: `User moved inventory stocks with IDs ${moveInventoryStockData
            .map((s) => s.inventory_stock_id)
            .join(', ')} to new locations`,
          tx,
        });
      },
      {
        isolationLevel: 'repeatable read',
      },
    );
  }

  unpackInventoryStock(
    newInventoryStocks: {
      location_id: string;
      quantity_on_hand: number;
    }[],
    sourceInventoryStockId: string,
    userId: string,
  ): Promise<void> {
    if (newInventoryStocks.length === 0) {
      throw new BadRequestException(
        'At least one inventory stock is required to unpack',
      );
    }

    const locationIds: Set<string> = new Set();
    let totalQuantityToUnpack: number = 0;

    for (const newIndividualStock of newInventoryStocks) {
      if (locationIds.has(newIndividualStock.location_id)) {
        throw new UnprocessableEntityException(
          `Duplicate location id ${newIndividualStock.location_id} is not allowed.`,
        );
      }

      locationIds.add(newIndividualStock.location_id);
      totalQuantityToUnpack += newIndividualStock.quantity_on_hand;
    }

    return this.db.transaction(async (tx) => {
      const sourceInventoryStockData: InventoryStockData[] =
        await this.repository.batchFetchByIds([sourceInventoryStockId], tx);
      const sourceInventoryStock: InventoryStockData | undefined =
        sourceInventoryStockData[0];

      if (!sourceInventoryStock) {
        throw new UnprocessableEntityException(
          `Inventory stock ${sourceInventoryStockId} not found`,
        );
      }

      if (
        newInventoryStocks.some(
          (stock) => stock.location_id === sourceInventoryStock.location_id,
        )
      ) {
        throw new UnprocessableEntityException(
          'Cannot unpack inventory stock to the same location as the source inventory stock.',
        );
      }

      if (
        sourceInventoryStock.quantity_on_hand -
          sourceInventoryStock.reserved_quantity <
        totalQuantityToUnpack
      ) {
        throw new UnprocessableEntityException(
          'Not enough unreserved quantity in the source inventory stock to unpack.',
        );
      }

      sourceInventoryStock.quantity_on_hand -= totalQuantityToUnpack;

      const newInventoryStock: InventoryStockInsertParams[] =
        newInventoryStocks.map((stock) => ({
          location_id: stock.location_id,
          batch_id: sourceInventoryStock.batch_id,
          quantity_on_hand: stock.quantity_on_hand,
          reserved_quantity: 0,
        }));

      await this.repository.batchInsert(newInventoryStock, tx);
      await this.repository.batchUpdate(sourceInventoryStockData, tx);

      await this.stockMovementService.batchInsert(
        newInventoryStocks.map((stock) => ({
          batch_id: sourceInventoryStock.batch_id,
          from_location_id: sourceInventoryStock.location_id,
          to_location_id: stock.location_id,
          quantity: stock.quantity_on_hand,
          movement_type: StockMovementTypeEnum.UNPACK,
        })),
        tx,
      );

      await this.activityLogsService.createLog({
        userId,
        operation: ActivityLogsOperationEnum.UPDATE,
        aiAgent: false,
        description: `User unpacked inventory stock with ID ${sourceInventoryStockId} into new inventory stocks at locations ${[
          ...locationIds,
        ].join(', ')}`,
        tx,
      });
    });
  }

  transferInventoryStock(
    transferInventoryStockData: {
      inventory_stock_id: string;
      quantity_to_transfer: number;
    }[],
    sourceInventoryStockId: string,
    userId: string,
  ): Promise<void> {
    if (transferInventoryStockData.length === 0) {
      throw new BadRequestException(
        'At least one inventory stock is required to transfer',
      );
    }

    const inventoryStockIds: Set<string> = new Set([sourceInventoryStockId]);
    for (const stock of transferInventoryStockData) {
      if (inventoryStockIds.has(stock.inventory_stock_id)) {
        throw new BadRequestException(
          `Inventory stock ID ${stock.inventory_stock_id} cannot be transferred more than once or to itself`,
        );
      }

      inventoryStockIds.add(stock.inventory_stock_id);
    }

    const totalQuantityToTransfer: number = transferInventoryStockData.reduce(
      (total, stock) => total + stock.quantity_to_transfer,
      0,
    );

    return this.db.transaction(
      async (tx) => {
        const fetchedInventoryStocks: InventoryStockData[] =
          await this.repository.batchFetchByIds([...inventoryStockIds], tx);
        const inventoryStocksById: Map<string, InventoryStockData> = new Map(
          fetchedInventoryStocks.map((stock) => [stock.id, stock]),
        );
        const sourceInventoryStock: InventoryStockData | undefined =
          inventoryStocksById.get(sourceInventoryStockId);

        if (!sourceInventoryStock) {
          throw new UnprocessableEntityException(
            `Source inventory stock ${sourceInventoryStockId} not found`,
          );
        }

        if (
          sourceInventoryStock.quantity_on_hand -
            sourceInventoryStock.reserved_quantity <
          totalQuantityToTransfer
        ) {
          throw new UnprocessableEntityException(
            `Source inventory stock ${sourceInventoryStockId} does not have enough unreserved quantity to transfer`,
          );
        }

        for (const stock of transferInventoryStockData) {
          const destinationInventoryStock: InventoryStockData | undefined =
            inventoryStocksById.get(stock.inventory_stock_id);

          if (!destinationInventoryStock) {
            throw new UnprocessableEntityException(
              `Destination inventory stock ${stock.inventory_stock_id} not found`,
            );
          }

          if (
            destinationInventoryStock.batch_id !== sourceInventoryStock.batch_id
          ) {
            throw new UnprocessableEntityException(
              `Inventory stock ${destinationInventoryStock.id} has a different batch ID than the source inventory stock`,
            );
          }

          destinationInventoryStock.quantity_on_hand +=
            stock.quantity_to_transfer;
        }

        sourceInventoryStock.quantity_on_hand -= totalQuantityToTransfer;

        await this.repository.batchUpdate(fetchedInventoryStocks, tx);

        await this.stockMovementService.batchInsert(
          transferInventoryStockData.map((stock) => {
            const destinationInventoryStock: InventoryStockData | undefined =
              inventoryStocksById.get(stock.inventory_stock_id);

            if (!destinationInventoryStock) {
              throw new UnprocessableEntityException(
                `Destination inventory stock ${stock.inventory_stock_id} not found`,
              );
            }

            return {
              batch_id: sourceInventoryStock.batch_id,
              from_location_id: sourceInventoryStock.location_id,
              to_location_id: destinationInventoryStock.location_id,
              quantity: stock.quantity_to_transfer,
              movement_type: StockMovementTypeEnum.TRANSFER,
            };
          }),
          tx,
        );

        await this.activityLogsService.createLog({
          userId,
          operation: ActivityLogsOperationEnum.UPDATE,
          aiAgent: false,
          description: `User transferred quantities from inventory stock with ID ${sourceInventoryStockId} to inventory stocks with IDs ${transferInventoryStockData
            .map((s) => s.inventory_stock_id)
            .join(', ')}`,
          tx,
        });
      },
      { isolationLevel: 'repeatable read' },
    );
  }
}
