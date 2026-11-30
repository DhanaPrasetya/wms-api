import type { orders } from '../../../../database/schema/orders';

export const ORDER_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDER_REPOSITORY_PORT',
);

export type OrderData = typeof orders.$inferSelect;

export interface OrderRepositoryInterface {
  index(): Promise<OrderData[]>;
}
