import type { stockMovements } from '../../../../database/schema/stock_movements';

export const STOCK_MOVEMENTS_REPOSITORY_PORT: unique symbol = Symbol(
  'STOCK_MOVEMENTS_REPOSITORY_PORT',
);

export type StockMovementData = typeof stockMovements.$inferSelect;

export interface StockMovementsRepositoryInterface {
  index(): Promise<StockMovementData[]>;
}
