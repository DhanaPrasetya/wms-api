import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { ApprovalStatusEnum, ApprovalTypeEnum } from '../../../enums/approvals';
import type { ApprovalData } from '../domain/port/approval.repository.port';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';
import ProcessingApprovalService from './processing.approval.service';

describe('ProcessingApprovalService', () => {
  const tx: DatabaseTransaction = {} as DatabaseTransaction;
  let service: ProcessingApprovalService;
  let db: { transaction: TestMock };
  let approvalRepository: {
    findByIdAndReviewerRole: TestMock;
    changeApprovalStatus: TestMock;
  };
  let productService: { insertProduct: TestMock };
  let uomService: { insertMultipleUom: TestMock };
  let purchaseOrderService: { insertPurchaseOrder: TestMock };
  let purchaseOrderItemsService: { batchInsertPurchaseOrderItems: TestMock };

  const approval = (
    type: string,
    payload: object,
    status: string = ApprovalStatusEnum.PENDING,
  ): ApprovalData =>
    ({
      id: 'approval-1',
      requested_by: 'user-1',
      reviewer_role: 'Manager',
      approval_type: type,
      title: 'Request approval',
      payload,
      status,
      reviewed_by: null,
      rejection_reason: null,
      reviewed_at: null,
      created_at: new Date(),
    }) as ApprovalData;

  beforeEach(() => {
    db = {
      transaction: createMock().mockImplementation(
        async (callback: (tx: DatabaseTransaction) => Promise<void>) =>
          callback(tx),
      ),
    };
    approvalRepository = {
      findByIdAndReviewerRole: createMock(),
      changeApprovalStatus: createMock().mockResolvedValue(undefined),
    };
    productService = {
      insertProduct: createMock().mockResolvedValue({ id: 'product-1' }),
    };
    uomService = {
      insertMultipleUom: createMock().mockResolvedValue(undefined),
    };
    purchaseOrderService = {
      insertPurchaseOrder: createMock().mockResolvedValue({ id: 'po-1' }),
    };
    purchaseOrderItemsService = {
      batchInsertPurchaseOrderItems: createMock().mockResolvedValue(undefined),
    };
    service = new ProcessingApprovalService(
      db as never,
      approvalRepository as never,
      productService as never,
      uomService as never,
      purchaseOrderService as never,
      purchaseOrderItemsService as never,
    );
  });

  const changeStatus = (status: string = ApprovalStatusEnum.APPROVED) =>
    service.changeApprovalStatus({
      id: 'approval-1',
      status,
      reviewedById: 'reviewer-1',
      reviewerRole: 'Manager',
    });

  it('creates a product and its UOMs before marking the approval complete', async () => {
    const payload: {
      name: string;
      ean_code: string;
      title: string;
      uom_metrics: { barcode: string; uom_name: string }[];
    } = {
      name: 'Rice',
      ean_code: '12345678',
      title: 'Add rice',
      uom_metrics: [{ barcode: '12345678', uom_name: 'bag' }],
    };
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval(ApprovalTypeEnum.PRODUCT_ADDITION, payload),
    );

    await changeStatus();

    expect(productService.insertProduct).toHaveBeenCalledWith(
      {
        name: 'Rice',
        ean_code: '12345678',
        description: undefined,
      },
      tx,
    );
    expect(uomService.insertMultipleUom).toHaveBeenCalledWith(
      'product-1',
      payload.uom_metrics,
      tx,
    );
    expect(approvalRepository.changeApprovalStatus).toHaveBeenCalledWith({
      id: 'approval-1',
      status: ApprovalStatusEnum.APPROVED,
      reviewedById: 'reviewer-1',
      tx,
    });
  });

  it('creates the PO and its items in the same transaction', async () => {
    const payload: {
      title: string;
      supplier_name: string;
      items: {
        product_id: string;
        uom_id: string;
        expected_quantity: string;
      }[];
    } = {
      title: 'Restock rice',
      supplier_name: 'Supplier One',
      items: [
        {
          product_id: 'product-1',
          uom_id: 'uom-1',
          expected_quantity: '4',
        },
      ],
    };
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval(ApprovalTypeEnum.PO_CREATION, payload),
    );

    await changeStatus();

    expect(purchaseOrderService.insertPurchaseOrder).toHaveBeenCalledWith(
      payload,
      tx,
    );
    expect(
      purchaseOrderItemsService.batchInsertPurchaseOrderItems,
    ).toHaveBeenCalledWith(payload.items, 'po-1', tx);
    expect(approvalRepository.changeApprovalStatus).toHaveBeenCalled();
  });

  it('updates a rejected approval without processing its payload', async () => {
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval(ApprovalTypeEnum.PO_CREATION, {}, ApprovalStatusEnum.PENDING),
    );

    await changeStatus(ApprovalStatusEnum.REJECTED);

    expect(purchaseOrderService.insertPurchaseOrder).not.toHaveBeenCalled();
    expect(approvalRepository.changeApprovalStatus).toHaveBeenCalledWith({
      id: 'approval-1',
      status: ApprovalStatusEnum.REJECTED,
      reviewedById: 'reviewer-1',
      tx,
    });
  });

  it('marks supported product-selling approvals without extra processing', async () => {
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval(ApprovalTypeEnum.SELLING_PRODUCT, {}),
    );

    await changeStatus();

    expect(approvalRepository.changeApprovalStatus).toHaveBeenCalledWith({
      id: 'approval-1',
      status: ApprovalStatusEnum.APPROVED,
      reviewedById: 'reviewer-1',
      tx,
    });
    expect(productService.insertProduct).not.toHaveBeenCalled();
    expect(purchaseOrderService.insertPurchaseOrder).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for an unknown approval', async () => {
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(null);

    await expect(changeStatus()).rejects.toBeInstanceOf(NotFoundException);
    expect(approvalRepository.changeApprovalStatus).not.toHaveBeenCalled();
  });

  it('rejects approvals that are no longer pending', async () => {
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval(ApprovalTypeEnum.PO_CREATION, {}, ApprovalStatusEnum.APPROVED),
    );

    await expect(changeStatus()).rejects.toBeInstanceOf(BadRequestException);
    expect(approvalRepository.changeApprovalStatus).not.toHaveBeenCalled();
  });

  it('rejects unsupported approval types', async () => {
    approvalRepository.findByIdAndReviewerRole.mockResolvedValue(
      approval('UNSUPPORTED', {}),
    );

    await expect(changeStatus()).rejects.toBeInstanceOf(BadRequestException);
    expect(approvalRepository.changeApprovalStatus).not.toHaveBeenCalled();
  });
});
