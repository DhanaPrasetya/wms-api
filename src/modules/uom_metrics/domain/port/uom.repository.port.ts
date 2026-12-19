import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const UOM_REPOSITORY_PORT: unique symbol = Symbol('UOM_REPOSITORY_PORT');

export type UomData = {
  id: string;
  barcode: string;
  barcode_type: string;
  uom_name: string;
  multiplier: number;
  selling_price: number | null;
  metric_name: string;
  photo: string | null;
  is_base_uom: boolean;
};

export interface UomDataWithProductAndStocks extends UomData {
  product: {
    id: string;
    name: string;
    inventory_batches:
      | {
          id: string;
          exp_date: string | null;
          inventory_stocks: {
            id: string;
            quantity_on_hand: number;
            reserved_quantity: number;
          }[];
        }[]
      | null;
  };
}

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
  batchFetchProductsStockSortedByExpDate(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomDataWithProductAndStocks[]>;
  batchFetchUomData(
    uomIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<UomData[]>;
}
