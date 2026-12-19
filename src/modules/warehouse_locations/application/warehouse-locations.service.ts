import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { WAREHOUSE_LOCATIONS_REPOSITORY_PORT } from '../domain/port/warehouse-locations.repository.port';
import type {
  InsertWarehouseLocationData,
  UpdateWarehouseLocationData,
  WarehouseLocationData,
  WarehouseLocationsRepositoryInterface,
} from '../domain/port/warehouse-locations.repository.port';
import ApprovalService from '../../approvals/application/approval.service';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { UserRolesEnum } from '../../../enums/userRoles';
import {
  database,
  DatabaseTransaction,
} from '../../../database/config/drizzleConnection';
import { DATABASE } from '../../../database/database.module';

export type RequestWarehouseLocationsAdditionData = {
  title: string;
  warehouse_locations: {
    location_code: string;
    zone: string;
  }[];
};

export type RequestWarehouseLocationsUpdateData = {
  title: string;
  warehouse_locations: {
    id: string;
    location_code?: string;
    zone?: string;
  }[];
};

@Injectable()
export class WarehouseLocationsService {
  constructor(
    @Inject(WAREHOUSE_LOCATIONS_REPOSITORY_PORT)
    private readonly repository: WarehouseLocationsRepositoryInterface,
    private readonly approvalService: ApprovalService,
    @Inject(DATABASE)
    private readonly db: typeof database,
  ) {}

  private async isLocationCodesDuplicate(
    location_codes: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    const isDuplicate: boolean = await this.repository.duplicationCheck(
      location_codes,
      tx,
    );
    return isDuplicate;
  }

  public async requestWarehouseLocationsAddition(
    request: RequestWarehouseLocationsAdditionData,
    userId: string,
  ) {
    const locationCodeArray: string[] = [];

    for (const warehouseLocation of request.warehouse_locations) {
      if (locationCodeArray.includes(warehouseLocation.location_code)) {
        throw new ConflictException(
          `Duplicate location_code '${warehouseLocation.location_code}' in the request is not allowed`,
        );
      }
      locationCodeArray.push(warehouseLocation.location_code);
    }

    await this.db.transaction(
      async (tx) => {
        const isDuplicate: boolean = await this.isLocationCodesDuplicate(
          locationCodeArray,
          tx,
        );

        if (isDuplicate) {
          throw new ConflictException(
            'One or more location_codes already exist in the system',
          );
        }

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          reviewerRole: UserRolesEnum.DIRECTOR,
          approvalType: ApprovalTypeEnum.WAREHOUSE_LOCATIONS_ADDITION,
          title: request.title,
          data: request.warehouse_locations,
          tx,
        });
      },
      { isolationLevel: 'read committed' },
    );
  }

  public async requestWarehouseLocationsUpdate(
    request: RequestWarehouseLocationsUpdateData,
    userId: string,
  ) {
    const locationCodeArray: string[] = [];
    const locationIdArray: string[] = [];

    for (const warehouseLocation of request.warehouse_locations) {
      if (warehouseLocation.location_code) {
        if (locationCodeArray.includes(warehouseLocation.location_code)) {
          throw new ConflictException(
            `Duplicate location_code '${warehouseLocation.location_code}' in the request is not allowed`,
          );
        }
        locationCodeArray.push(warehouseLocation.location_code);
      }
      if (locationIdArray.includes(warehouseLocation.id)) {
        throw new ConflictException(
          `Duplicate location_id '${warehouseLocation.id}' in the request is not allowed`,
        );
      }
      locationIdArray.push(warehouseLocation.id);
    }

    await this.db.transaction(
      async (tx) => {
        const isDuplicate: boolean = await this.isLocationCodesDuplicate(
          locationCodeArray,
          tx,
        );

        if (isDuplicate) {
          throw new ConflictException(
            'One or more location_codes already exist in the system',
          );
        }

        await this.approvalService.createApprovalRequest({
          requestedByUserId: userId,
          reviewerRole: UserRolesEnum.DIRECTOR,
          approvalType: ApprovalTypeEnum.WAREHOUSE_LOCATIONS_UPDATE,
          title: request.title,
          data: request.warehouse_locations,
          tx,
        });
      },
      {
        isolationLevel: 'read committed',
      },
    );
  }

  public async insertWarehouseLocations(
    param: InsertWarehouseLocationData,
    tx?: DatabaseTransaction,
  ) {
    await this.repository.batchInsertWarehouseLocations(param, tx);
  }

  public async updateWarehouseLocations(
    param: UpdateWarehouseLocationData,
    tx?: DatabaseTransaction,
  ) {
    await this.repository.batchUpdateWarehouseLocations(param, tx);
  }

  public async findByLocationCode(
    location_code: string,
    tx?: DatabaseTransaction,
  ): Promise<WarehouseLocationData> {
    return await this.repository.findByLocationCode(location_code, tx);
  }

  index() {
    return this.repository.index();
  }
}
