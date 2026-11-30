import { jest } from '@jest/globals';
import { createMock, type TestMock } from '../../../test/helpers/jest-mock';
import { CacheService } from './cache.service';

describe('CacheService', () => {
  const cachePort: Record<string, TestMock> = {
    get: createMock(),
    set: createMock(),
    delete: createMock(),
    getUserDataFromRefreshToken: createMock(),
    initializeOrAddRateLimitCount: createMock(),
  };
  let service: CacheService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CacheService(cachePort as never);
  });

  it('delegates get, set, and delete operations', async () => {
    cachePort.get.mockResolvedValue('cached-value');
    cachePort.set.mockResolvedValue(undefined);
    cachePort.delete.mockResolvedValue(undefined);

    await expect(service.get('key')).resolves.toBe('cached-value');
    await service.set('key', 30, { value: 1 });
    await service.delete('key');

    expect(cachePort.get).toHaveBeenCalledWith('key');
    expect(cachePort.set).toHaveBeenCalledWith('key', 30, { value: 1 });
    expect(cachePort.delete).toHaveBeenCalledWith('key');
  });

  it('delegates refresh-token lookups', async () => {
    const payload: { id: string } = { id: 'user-1' };
    cachePort.getUserDataFromRefreshToken.mockResolvedValue(payload);

    await expect(
      service.getUserDataFromRefreshToken('refresh-token'),
    ).resolves.toBe(payload);
    expect(cachePort.getUserDataFromRefreshToken).toHaveBeenCalledWith(
      'refresh-token',
    );
  });

  it('applies the user rate-limit parameters and allows requests below the limit', async () => {
    cachePort.initializeOrAddRateLimitCount.mockResolvedValue({
      count: 79,
      remainingTtlInSecond: 15,
    });

    await expect(service.isPassUserIdRateLimit('user-1')).resolves.toEqual({
      isPass: true,
      remainingTtlInSecond: 15,
    });
    expect(cachePort.initializeOrAddRateLimitCount).toHaveBeenCalledWith(
      'rate-limit:user-1',
      60,
      80,
    );
  });

  it('blocks requests at the user rate limit', async () => {
    cachePort.initializeOrAddRateLimitCount.mockResolvedValue({
      count: 80,
      remainingTtlInSecond: 20,
    });

    await expect(service.isPassUserIdRateLimit('user-1')).resolves.toEqual({
      isPass: false,
      remainingTtlInSecond: 20,
    });
  });
});
