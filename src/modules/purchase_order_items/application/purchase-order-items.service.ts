import { Inject, Injectable } from '@nestjs/common';
import { PURCHASE_ORDER_ITEMS_REPOSITORY_PORT } from '../domain/port/purchase-order-items.repository.port';
import type {
  PurchaseOrderItemInsertData,
  PurchaseOrderItemsRepositoryInterface,
} from '../domain/port/purchase-order-items.repository.port';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';

@Injectable()
export default class PurchaseOrderItemsService {
  constructor(
    @Inject(PURCHASE_ORDER_ITEMS_REPOSITORY_PORT)
    private readonly repository: PurchaseOrderItemsRepositoryInterface,
  ) {}

  index() {
    return this.repository.index();
  }

  public async batchInsertPurchaseOrderItems(
    items: {
      product_id: string;
      uom_id: string;
      expected_quantity: number;
    }[],
    purchaseOrderId: string,
    tx: DatabaseTransaction,
  ): Promise<void> {
    const insertData: PurchaseOrderItemInsertData[] = items.map((item) => ({
      po_id: purchaseOrderId,
      product_id: item.product_id,
      uom_id: item.uom_id,
      expected_quantity: Number(item.expected_quantity),
    }));

    return this.repository.batchInsert(insertData, tx);
  }

  public async batchIncrementPurchaseOrderItems(
    purchaseOrderId: string,
    items: {
      product_id: string;
      uom_id: string;
      received_quantity: number;
    }[],
    tx?: DatabaseTransaction,
  ): Promise<void> {
    return this.repository.batchIncrement(purchaseOrderId, items, tx);
  }
}
