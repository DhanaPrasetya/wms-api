import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';
import type { warehouseLocations } from '../../../../database/schema/warehouse_locations';

export const WAREHOUSE_LOCATIONS_REPOSITORY_PORT: unique symbol = Symbol(
  'WAREHOUSE_LOCATIONS_REPOSITORY_PORT',
);

export type WarehouseLocationData = typeof warehouseLocations.$inferSelect;

export type InsertWarehouseLocationData = {
  location_code: string;
  zone: string;
}[];

export type UpdateWarehouseLocationData = {
  id: string;
  location_code?: string;
  zone?: string;
}[];

export interface WarehouseLocationsRepositoryInterface {
  index(): Promise<WarehouseLocationData[]>;
  batchInsertWarehouseLocations(
    param: InsertWarehouseLocationData,
    tx?: DatabaseTransaction,
  ): Promise<void>;
  batchUpdateWarehouseLocations(
    param: UpdateWarehouseLocationData,
    tx?: DatabaseTransaction,
  ): Promise<void>;
  duplicationCheck(
    location_codes: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean>;
}
