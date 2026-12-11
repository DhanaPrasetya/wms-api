import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';

export const STOCK_MOVEMENTS_REPOSITORY_PORT: unique symbol = Symbol(
  'STOCK_MOVEMENTS_REPOSITORY_PORT',
);

export interface StockMovementInsertData {
  batch_id: string;
  from_location_id?: string | null;
  to_location_id?: string | null;
  quantity: number;
  movement_type: string;
}

export interface StockMovementData extends StockMovementInsertData {
  id: string;
  created_at: Date;
}

export interface StockMovementsRepositoryInterface {
  index(): Promise<StockMovementData[]>;
  batchInsert(
    data: StockMovementInsertData[],
    tx?: DatabaseTransaction,
  ): Promise<void>;
}
