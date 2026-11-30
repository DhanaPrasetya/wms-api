import type { DatabaseTransaction } from '../../../database/config/drizzleConnection';
import UomService from './uom.service';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('UomService', () => {
  it('maps product ID into each UOM before batch insert', async () => {
    const repository: { batchInsert: TestMock } = {
      batchInsert: createMock().mockResolvedValue(undefined),
    };
    const service: UomService = new UomService(repository as never);
    const tx: DatabaseTransaction = {} as DatabaseTransaction;
    const uoms: {
      barcode: string;
      barcode_type: string;
      uom_name: string;
      multiplier: number;
      metric_name: string;
      is_base_uom: boolean;
    }[] = [
      {
        barcode: '12345678901234',
        barcode_type: 'ITF-14',
        uom_name: 'case',
        multiplier: 12,
        metric_name: 'unit',
        is_base_uom: false,
      },
    ];

    await service.insertMultipleUom('product-1', uoms, tx);

    expect(repository.batchInsert).toHaveBeenCalledWith(
      [{ ...uoms[0], product_id: 'product-1' }],
      tx,
    );
  });

  it('delegates duplicate barcode checks', async () => {
    const repository: { isDuplicateUomBarcodeExist: TestMock } = {
      isDuplicateUomBarcodeExist: createMock().mockResolvedValue(true),
    };
    const service: UomService = new UomService(repository as never);
    const tx: DatabaseTransaction = {} as DatabaseTransaction;

    await expect(
      service.isDuplicateUomBarcodeExist(['12345678901234'], tx),
    ).resolves.toBe(true);
    expect(repository.isDuplicateUomBarcodeExist).toHaveBeenCalledWith(
      ['12345678901234'],
      tx,
    );
  });

  it('delegates UOM existence checks', async () => {
    const repository: { isUomExist: TestMock } = {
      isUomExist: createMock().mockResolvedValue(false),
    };
    const service: UomService = new UomService(repository as never);

    await expect(service.isUomExist(['uom-1'])).resolves.toBe(false);
    expect(repository.isUomExist).toHaveBeenCalledWith(['uom-1'], undefined);
  });
});
