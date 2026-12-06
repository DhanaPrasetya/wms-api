import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { inArray, SQL, sql, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE } from '../../../database/database.module';
import * as schema from '../../../database/schema';
import type {
  InsertWarehouseLocationData,
  UpdateWarehouseLocationData,
  WarehouseLocationData,
  WarehouseLocationsRepositoryInterface,
} from '../domain/port/warehouse-locations.repository.port';
import { isDatabaseError } from '../../../common/helper/db-error.utils';
import { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export class DrizzleWarehouseLocationsRepository implements WarehouseLocationsRepositoryInterface {
  constructor(
    @Inject(DATABASE) private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async index(): Promise<WarehouseLocationData[]> {
    return this.db.select().from(schema.warehouseLocations);
  }

  public async batchInsertWarehouseLocations(
    param: InsertWarehouseLocationData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      await executor.insert(schema.warehouseLocations).values(param).execute();
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23505') {
          throw new ConflictException('Location code already exists!');
        }
      }

      throw error;
    }
  }

  public async batchUpdateWarehouseLocations(
    param: UpdateWarehouseLocationData,
    tx?: DatabaseTransaction,
  ): Promise<void> {
    if (param.length === 0) {
      return;
    }

    try {
      const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

      const locationCodeCase: SQL<unknown> = sql`CASE ${schema.warehouseLocations.id}
        ${sql.join(
          param.map(
            (location) =>
              sql`WHEN ${location.id} THEN ${location.location_code ?? sql`${schema.warehouseLocations.location_code}`}`,
          ),
          sql` `,
        )}
        ELSE ${schema.warehouseLocations.location_code}
      END`;
      const zoneCase: SQL<unknown> = sql`CASE ${schema.warehouseLocations.id}
        ${sql.join(
          param.map(
            (location) =>
              sql`WHEN ${location.id} THEN ${location.zone ?? sql`${schema.warehouseLocations.zone}`}`,
          ),
          sql` `,
        )}
        ELSE ${schema.warehouseLocations.zone}
      END`;

      await executor
        .update(schema.warehouseLocations)
        .set({
          location_code: locationCodeCase,
          zone: zoneCase,
        })
        .where(
          inArray(
            schema.warehouseLocations.id,
            param.map((location) => location.id),
          ),
        );
    } catch (error: unknown) {
      if (isDatabaseError(error)) {
        const errorCode: string | undefined = error.code || error.cause?.code;

        if (errorCode === '23505') {
          throw new ConflictException('The same location code already exists!');
        }
      }

      throw error;
    }
  }

  public async duplicationCheck(
    location_codes: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db; // Use the provided transaction if available, otherwise use the default database connection

    const existingLocations: WarehouseLocationData[] = await executor
      .select()
      .from(schema.warehouseLocations)
      .where(inArray(schema.warehouseLocations.location_code, location_codes));

    return existingLocations.length > 0;
  }

  public async findByLocationCode(
    location_code: string,
    tx?: DatabaseTransaction,
  ): Promise<WarehouseLocationData> {
    const executor: typeof this.db | DatabaseTransaction = tx ?? this.db;

    const [warehouseLocation]: WarehouseLocationData[] = await executor
      .select()
      .from(schema.warehouseLocations)
      .where(eq(schema.warehouseLocations.location_code, location_code))
      .limit(1);

    if (!warehouseLocation) {
      throw new Error(
        `Warehouse location with code '${location_code}' does not exist`,
      );
    }

    return warehouseLocation;
  }
}
