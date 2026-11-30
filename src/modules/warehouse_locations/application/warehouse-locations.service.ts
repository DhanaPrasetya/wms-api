import { Inject, Injectable } from '@nestjs/common';
import { WAREHOUSE_LOCATIONS_REPOSITORY_PORT } from '../domain/port/warehouse-locations.repository.port';
import type { WarehouseLocationsRepositoryInterface } from '../domain/port/warehouse-locations.repository.port';

@Injectable()
export class WarehouseLocationsService {
  constructor(
    @Inject(WAREHOUSE_LOCATIONS_REPOSITORY_PORT)
    private readonly repository: WarehouseLocationsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }
}
