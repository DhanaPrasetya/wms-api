import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const UOM_REPOSITORY_PORT: unique symbol = Symbol('UOM_REPOSITORY_PORT');

export type UomInsertData = {
  product_id: string;
  itf_14: string;
  uom_name: string;
  multiplier: number;
  metric_name: string;
  is_base_uom: boolean;
};

export interface UomRepositoryInterface {
  batchInsert(uoms: UomInsertData[], trx?: DatabaseTransaction): Promise<void>;
}
