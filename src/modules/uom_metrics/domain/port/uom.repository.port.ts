import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const UOM_REPOSITORY_PORT: unique symbol = Symbol('UOM_REPOSITORY_PORT');

export type UomInsertData = {
  product_id: string;
  barcode: string;
  barcode_type: string;
  uom_name: string;
  multiplier: number;
  metric_name: string;
  is_base_uom: boolean;
};

export type UomPriceSellingPriceUpdateDataPayload = {
  id: string;
  selling_price: number;
}[];

export interface UomRepositoryInterface {
  batchInsert(uoms: UomInsertData[], trx?: DatabaseTransaction): Promise<void>;
  isDuplicateUomBarcodeExist(
    barcodes: string[],
    trx?: DatabaseTransaction,
  ): Promise<boolean>;
  isUomExist(uomIds: string[], tx?: DatabaseTransaction): Promise<boolean>;
  batchUpdateSellingPrice(
    uoms: UomPriceSellingPriceUpdateDataPayload,
    trx?: DatabaseTransaction,
  ): Promise<void>;
}
