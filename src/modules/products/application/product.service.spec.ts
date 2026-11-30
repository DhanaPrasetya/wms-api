import { BadRequestException, ConflictException } from '@nestjs/common';
import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import { ApprovalTypeEnum } from '../../../enums/approvals';
import { UserRolesEnum } from '../../../enums/userRoles';
import ProductService from './product.service';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('ProductService', () => {
  const tx: DatabaseTransaction = {} as DatabaseTransaction;
  let service: ProductService;
  let db: { transaction: TestMock };
  let repository: Record<string, TestMock>;
  let approvalService: { createApprovalRequest: TestMock };
  let uomService: {
    isDuplicateUomBarcodeExist: TestMock;
  };

  beforeEach(() => {
    db = {
      transaction: createMock().mockImplementation(
        async (callback: (tx: DatabaseTransaction) => Promise<void>) =>
          callback(tx),
      ),
    };
    repository = {
      index: createMock().mockResolvedValue([]),
      findByEanCode: createMock().mockResolvedValue(null),
      insert: createMock().mockResolvedValue({ id: 'product-1' }),
      isProductExist: createMock().mockResolvedValue(true),
    };
    approvalService = {
      createApprovalRequest: createMock().mockResolvedValue(undefined),
    };
    uomService = {
      isDuplicateUomBarcodeExist: createMock().mockResolvedValue(false),
    };
    service = new ProductService(
      db as never,
      repository as never,
      approvalService as never,
      uomService as never,
    );
  });

  it('passes pagination and search arguments to the repository', async () => {
    const products: { id: string }[] = [{ id: 'product-1' }];
    repository.index.mockResolvedValue(products);

    await expect(service.index(2, 15, 'desc', 'rice')).resolves.toBe(products);
    expect(repository.index).toHaveBeenCalledWith(2, 15, 'desc', 'rice');
  });

  it('creates a product through the repository', async () => {
    const data: { name: string; ean_code: string } = {
      name: 'Rice',
      ean_code: '12345678',
    };
    const product: { id: string } = { id: 'product-1' };
    repository.insert.mockResolvedValue(product);

    await expect(service.insertProduct(data)).resolves.toBe(product);
    expect(repository.insert).toHaveBeenCalledWith(data, undefined);
  });

  it('delegates product existence checks with the transaction', async () => {
    await expect(service.isProductExist(['product-1'], tx)).resolves.toBe(true);
    expect(repository.isProductExist).toHaveBeenCalledWith(['product-1'], tx);
  });

  it('creates a PO-style product approval with the submitted data and transaction', async () => {
    const request: {
      title: string;
      name: string;
      ean_code: string;
      uom_metrics: {
        barcode: string;
        barcode_type: string;
        uom_name: string;
        multiplier: number;
        metric_name: string;
        is_base_uom: boolean;
      }[];
    } = {
      title: 'Add rice',
      name: 'Rice',
      ean_code: '12345678',
      uom_metrics: [
        {
          barcode: '12345678',
          barcode_type: 'EAN-13',
          uom_name: 'bag',
          multiplier: 1,
          metric_name: 'unit',
          is_base_uom: true,
        },
      ],
    };

    await service.requestProductAddition('user-1', request);

    expect(approvalService.createApprovalRequest).toHaveBeenCalledWith({
      requestedByUserId: 'user-1',
      approvalType: ApprovalTypeEnum.PRODUCT_ADDITION,
      reviewerRole: UserRolesEnum.MANAGER,
      title: request.title,
      data: request,
      tx,
    });
    expect(db.transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'serializable',
    });
  });

  it('rejects duplicate EAN codes before creating an approval', async () => {
    repository.findByEanCode.mockResolvedValue({ id: 'existing-product' });

    await expect(
      service.requestProductAddition('user-1', {
        title: 'Add rice',
        name: 'Rice',
        ean_code: '12345678',
        uom_metrics: [
          {
            barcode: '12345678',
            barcode_type: 'EAN-13',
            uom_name: 'bag',
            multiplier: 1,
            metric_name: 'unit',
            is_base_uom: true,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('rejects duplicate UOM barcodes before creating an approval', async () => {
    uomService.isDuplicateUomBarcodeExist.mockResolvedValue(true);

    await expect(
      service.requestProductAddition('user-1', {
        title: 'Add rice',
        name: 'Rice',
        ean_code: '12345678',
        uom_metrics: [
          {
            barcode: '12345678',
            barcode_type: 'EAN-13',
            uom_name: 'bag',
            multiplier: 1,
            metric_name: 'unit',
            is_base_uom: true,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(approvalService.createApprovalRequest).not.toHaveBeenCalled();
  });

  it('rejects requests with multiple base UOMs', async () => {
    await expect(
      service.requestProductAddition('user-1', {
        title: 'Add rice',
        name: 'Rice',
        ean_code: '12345678',
        uom_metrics: [
          {
            barcode: '12345678',
            barcode_type: 'EAN-13',
            uom_name: 'bag',
            multiplier: 1,
            metric_name: 'unit',
            is_base_uom: true,
          },
          {
            barcode: '12345679',
            barcode_type: 'EAN-13',
            uom_name: 'box',
            multiplier: 2,
            metric_name: 'unit',
            is_base_uom: true,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
