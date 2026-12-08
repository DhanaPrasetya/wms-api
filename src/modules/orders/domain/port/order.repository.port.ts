import { DatabaseTransaction } from '../../../../database/config/drizzleConnection';
import { OrderStatusEnum } from '../../../../enums/orderStatus';

export const ORDER_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDER_REPOSITORY_PORT',
);

export interface OrderData {
  id: string;
  status: string;
  created_at: Date;
  deleted_at?: Date | null;
}

export interface OrderRepositoryInterface {
  index(): Promise<OrderData[]>;
  insert(status: OrderStatusEnum, tx?: DatabaseTransaction): Promise<OrderData>;
}
