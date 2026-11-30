import { BadRequestException } from '@nestjs/common';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { UserRolesEnum } from '../../../enums/userRoles';
import { PurchaseOrderStatusEnum } from '../../../enums/purchaseOrder';
import type { RequestPurchaseOrderData } from './purchase-order.service';
import PurchaseOrderService from './purchase-order.service';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('PurchaseOrderService', () => {
  const tx: DatabaseTransaction = {} as DatabaseTransaction;
  const request: RequestPurchaseOrderData = {
    title: 'Restock rice',
    supplier_name: 'Supplier One',
    items: [
      {
        product_id: 'product-1',
        uom_id: 'uom-1',
        expected_quantity: '12',
      },
    ],
  };

  let service: PurchaseOrderService;
  let db: { transaction: TestMock };
  let repository: { index: TestMock; insertPurchaseOrder: TestMock };
  let approvalService: { createApprovalRequest: TestMock };
  let productService: { isProductExist: TestMock };
  let uomService: { isUomExist: TestMock };

  beforeEach(() => {
    db = {
      transaction: createMock().mockImplementation(
        async (callback: (tx: DatabaseTransaction) => Promise<void>) =>
          callback(tx),
      ),
    };
    repository = {
      index: createMock().mockResolvedValue([]),
      insertPurchaseOrder: createMock().mockResolvedValue({
        id: 'purchase-order-1',
        po_number: 'PO-20261201-12345678',
        supplier_name: request.supplier_name,
        status: PurchaseOrderStatusEnum.OPEN,
        created_at: new Date(),
        updated_at: null,
      }),
    };
    approvalService = {
      createApprovalRequest: createMock().mockResolvedValue(undefined),
    };
    productService = { isProductExist: createMock().mockResolvedValue(true) };
    uomService = { isUomExist: createMock().mockResolvedValue(true) };
    service = new PurchaseOrderService(
      db as never,
      repository as never,
      approvalService as never,
      productService as never,
      uomService as never,
    );
  });

  it('validates product and UOM IDs before creating an approval request', async () => {
    await service.createPurchaseOrder('user-1', request);

    expect(productService.isProductExist).toHaveBeenCalledWith(
      ['product-1'],
      tx,
    );
    expect(uomService.isUomExist).toHaveBeenCalledWith(['uom-1'], tx);
    expect(approvalService.createApprovalRequest).toHaveBeenCalledWith({
      requestedByUserId: 'user-1',
      reviewerRole: UserRolesEnum.MANAGER,
      approvalType: ApprovalTypeEnum.PO_CREATION,
      title: request.title,
      data: { ...request, status: PurchaseOrderStatusEnum.OPEN },
      tx,
    });
    expect(db.transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'serializable',
    });
  });

  it('rejects requests containing missing or inactive products', async () => {
    productService.isProductExist.mockResolvedValue(false);

    await expect(
      service.createPurchaseOrder('user-1', request),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(uomService.isUomExist).not.toHaveBeenCalled();
    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('rejects requests containing missing or inactive UOMs', async () => {
    uomService.isUomExist.mockResolvedValue(false);

    await expect(
      service.createPurchaseOrder('user-1', request),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('generates a PO number and persists an open purchase order', async () => {
    const txArgument: DatabaseTransaction = {} as DatabaseTransaction;
    const inserted: Awaited<
      ReturnType<PurchaseOrderService['insertPurchaseOrder']>
    > = await service.insertPurchaseOrder(request, txArgument);

    expect(inserted.id).toBe('purchase-order-1');
    expect(repository.insertPurchaseOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        po_number: expect.stringMatching(/^PO-\d{8}-[A-F0-9]{8}$/),
        supplier_name: request.supplier_name,
        status: PurchaseOrderStatusEnum.OPEN,
      }),
      txArgument,
    );
  });

  it('delegates index to its repository', async () => {
    const orders: { id: string }[] = [{ id: 'purchase-order-1' }];
    repository.index.mockResolvedValue(orders);

    await expect(service.index()).resolves.toBe(orders);
    expect(repository.index).toHaveBeenCalledTimes(1);
  });
});
