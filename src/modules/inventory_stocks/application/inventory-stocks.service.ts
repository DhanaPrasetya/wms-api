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
} from '../domain/port/inventory-stocks.repository.port';
import {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';
import { ActivityLogsService } from '../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../enums/activityLogsOperation';

@Injectable()
export class InventoryStocksService {
  constructor(
    @Inject(INVENTORY_STOCKS_REPOSITORY_PORT)
    private readonly repository: InventoryStocksRepositoryInterface,
    @Inject(DATABASE)
    private readonly db: typeof database,
    private readonly activityLogsService: ActivityLogsService,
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

  async mergeStockData(
    inventoryStockIds: string[],
    targetInventoryStockId: string,
    userId: string,
  ): Promise<void> {
    const inventoryStockIdArray: string[] = [];

    for (const inventoryStockId of inventoryStockIds) {
      inventoryStockIdArray.push(inventoryStockId);
      if (inventoryStockIdArray.includes(inventoryStockId)) {
        throw new BadRequestException(
          `Duplicate inventory stock ID ${inventoryStockId} is not allowed`,
        );
      }
    }

    inventoryStockIds.push(targetInventoryStockId);

    await this.db.transaction(
      async (tx) => {
        const fetchedInventoryStocksData: InventoryStockData[] =
          await this.repository.batchFetchByIds(inventoryStockIdArray, tx);

        const targetInventoryStock: InventoryStockData | undefined =
          fetchedInventoryStocksData.find(
            (stock) => stock.id === targetInventoryStockId,
          );

        if (!targetInventoryStock) {
          throw new UnprocessableEntityException(
            `Target inventory stock with ID ${targetInventoryStockId} not found`,
          );
        }

        fetchedInventoryStocksData.pop(); // Remove the target inventory stock from the array to avoid double counting

        for (const fetchedInventoryStock of fetchedInventoryStocksData) {
          if (
            fetchedInventoryStock.batch_id !== targetInventoryStock?.batch_id
          ) {
            throw new UnprocessableEntityException(
              `Inventory stock ${fetchedInventoryStock.id} has a different batch ID than the target inventory stock`,
            );
          }

          targetInventoryStock.quantity_on_hand += // Add the quantity of the merged stock to the target stock
            fetchedInventoryStock.quantity_on_hand;
          fetchedInventoryStock.quantity_on_hand = 0; // Set the quantity of the merged stock to 0
        }

        fetchedInventoryStocksData.push(targetInventoryStock); // Add the updated target inventory stock back to the array

        await this.repository.batchUpdate(fetchedInventoryStocksData, tx); // Update all the inventory stocks in the database, including the target stock and the merged stocks

        await this.activityLogsService.createLog({
          userId,
          operation: ActivityLogsOperationEnum.UPDATE,
          aiAgent: false,
          description: `User merged inventory stocks with IDs ${inventoryStockIds.join(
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
}
