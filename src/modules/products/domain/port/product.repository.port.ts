import type { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const PRODUCT_REPOSITORY_PORT: unique symbol = Symbol(
  // token for dependency injection
  'PRODUCT_REPOSITORY_PORT',
);

export type ProductData = {
  id: string;
  name: string;
  ean_code: string;
  description: string | null;
  photo: string | null;
  created_at: Date;
  updated_at: Date | null;
  deleted_at: Date | null;
};

export interface ProductInsertPayload {
  products: {
    name: string;
    ean_code: string;
    description?: string;
    uom_metrics: {
      barcode: string;
      barcode_type: string;
      uom_name: string;
      multiplier: number;
      metric_name: string;
      is_base_uom: boolean;
    }[];
  }[];
}

export type ProductsInsertData = {
  name: string;
  ean_code: string;
  description?: string;
}[];

export interface ProductRepositoryInterface {
  index(
    page: number,
    limit: number,
    order_by: string,
    name?: string,
  ): Promise<ProductData[]>;
  batchInsert(
    data: ProductsInsertData,
    tx?: DatabaseTransaction,
  ): Promise<ProductData[]>;
  findByEanCode(
    ean_code: string,
    tx?: DatabaseTransaction,
  ): Promise<ProductData | null>;
  isDuplicateEansCodeExist(
    ean_codes: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean>;
  isProductExist(
    productIds: string[],
    tx?: DatabaseTransaction,
  ): Promise<boolean>;
}
