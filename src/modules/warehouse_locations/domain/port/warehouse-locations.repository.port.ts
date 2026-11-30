import type { warehouseLocations } from '../../../../database/schema/warehouse_locations';

export const WAREHOUSE_LOCATIONS_REPOSITORY_PORT: unique symbol = Symbol(
  'WAREHOUSE_LOCATIONS_REPOSITORY_PORT',
);

export type WarehouseLocationData = typeof warehouseLocations.$inferSelect;

export interface WarehouseLocationsRepositoryInterface {
  index(): Promise<WarehouseLocationData[]>;
}
