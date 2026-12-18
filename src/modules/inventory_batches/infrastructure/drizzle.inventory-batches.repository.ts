import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  BatchInsertParams,
  BatchUpdateParams,
  InventoryBatchData,
  InventoryBatchesRepositoryInterface,
} from '../domain/port/inventory-batches.repository.port';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { eq, inArray } from 'drizzle-orm';

@Injectable()
export class DrizzleInventoryBatchesRepository implements InventoryBatchesRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<InventoryBatchData[]> {
    throw new Error('Not implemented');
  }

  async batchInsert(
    params: BatchInsertParams[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

      return await executor
        .insert(schema.inventoryBatches)
        .values(params)
        .returning();
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23503') {
          throw new UnprocessableEntityException(
            'One or more po id or product id do not exist in the system.',
          );
        }
      }
      throw error;
    }
  }

  async batchUpdate(
    params: BatchUpdateParams[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]> {
    if (params.length === 0) return [];

    const runUpdate = async (
      executor: typeof this.db | DatabaseTransaction,
    ): Promise<InventoryBatchData[]> => {
      const results: InventoryBatchData[] = [];

      for (const item of params) {
        // Destructure the identifier from the fields you want to update
        const { id, ...dataToUpdate } = item;

        const [updated] = await executor
          .update(schema.inventoryBatches)
          .set(dataToUpdate)
          .where(eq(schema.inventoryBatches.id, id))
          .returning();

        if (!updated) {
          throw new BadRequestException(
            `Inventory batch not found for id ${id}`,
          );
        }

        results.push(updated);
      }

      return results;
    };

    try {
      if (tx) {
        return await runUpdate(tx);
      } else {
        return await this.db.transaction(async (newTx) => {
          return await runUpdate(newTx);
        });
      }
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;
        if (errorCode === '23505') {
          throw new ConflictException('Duplicate entry in inventory batches');
        }
        if (errorCode === '23503') {
          throw new BadRequestException(
            'Inventory batch references a record that does not exist',
          );
        }
        if (errorCode === '23514') {
          throw new BadRequestException(
            'Inventory batch update violates check constraint',
          );
        }
      }

      throw error;
    }
  }

  async batchFetchByPoIds(
    poIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<InventoryBatchData[]> {
    if (poIds.length === 0) return [];

    const uniquePoIds: string[] = [...new Set(poIds)];
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const batches: InventoryBatchData[] = await executor
      .select()
      .from(schema.inventoryBatches)
      .where(inArray(schema.inventoryBatches.po_id, uniquePoIds));

    // Safeguard: compare unique po_ids found vs requested
    const foundPoIds: Set<string> = new Set(batches.map((b) => b.po_id));
    if (foundPoIds.size !== uniquePoIds.length) {
      const missingPoIds: string[] = uniquePoIds.filter(
        (id) => !foundPoIds.has(id),
      );
      throw new NotFoundException(
        `Inventory batches not found for PO IDs: ${missingPoIds.join(', ')}`,
      );
    }

    return batches;
  }
}
