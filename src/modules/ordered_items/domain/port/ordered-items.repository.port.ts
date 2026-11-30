import type { orderedItems } from '../../../../database/schema/ordered_items';

export const ORDERED_ITEMS_REPOSITORY_PORT: unique symbol = Symbol(
  'ORDERED_ITEMS_REPOSITORY_PORT',
);

export type OrderedItemData = typeof orderedItems.$inferSelect;

export interface OrderedItemsRepositoryInterface {
  index(): Promise<OrderedItemData[]>;
}
