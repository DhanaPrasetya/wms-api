import { Injectable, Inject } from '@nestjs/common';
import { UOM_REPOSITORY_PORT } from '../domain/port/uom.repository.port';
import type {
  UomRepositoryInterface,
  UomInsertData,
} from '../domain/port/uom.repository.port';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';

type UomData = {
  barcode: string;
  barcode_type: string;
  uom_name: string;
  multiplier: number;
  metric_name: string;
  is_base_uom: boolean;
};

@Injectable()
export default class UomService {
  constructor(
    @Inject(UOM_REPOSITORY_PORT)
    private readonly uomRepository: UomRepositoryInterface,
  ) {}

  public async insertMultipleUom(
    productId: string,
    uoms: UomData[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    const uomInsertData: UomInsertData[] = uoms.map((uom) => ({
      // map the UomData to UomInsertData
      product_id: productId,
      barcode: uom.barcode,
      barcode_type: uom.barcode_type,
      uom_name: uom.uom_name,
      multiplier: uom.multiplier,
      metric_name: uom.metric_name,
      is_base_uom: uom.is_base_uom,
    }));

    return await this.uomRepository.batchInsert(uomInsertData, tx);
  }

  public async isDuplicateUomBarcodeExist(
    barcodes: string[],
    trx?: DatabaseTransaction,
  ): Promise<boolean> {
    return await this.uomRepository.isDuplicateUomBarcodeExist(barcodes, trx);
  }

  public async isUomExist(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean> {
    return this.uomRepository.isUomExist(uomIds, tx);
  }
}
