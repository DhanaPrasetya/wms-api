import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const WAREHOUSE_LOCATIONS_REPOSITORY_PORT: unique symbol = Symbol(
  'WAREHOUSE_LOCATIONS_REPOSITORY_PORT',
);

export interface WarehouseLocationData {
  id: string;
  location_code: string;
  zone: string;
  is_po_dock_location: boolean;
  created_at: Date;
  updated_at: Date | null;
  deleted_at: Date | null;
}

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
  findByLocationCode(
    location_code: string,
    tx?: DatabaseTransaction,
  ): Promise<WarehouseLocationData>;
}
