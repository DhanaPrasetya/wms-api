import { jest } from '@jest/globals';
import { SettingsEnum } from '../../../enums/settings';
import { ContextAccessError } from '../../../enums/contextAccess';
import { SettingService } from './setting.service';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('SettingService', () => {
  let service: SettingService;
  let repository: { index: TestMock; updateSetting: TestMock };
  let cache: { get: TestMock; set: TestMock; delete: TestMock };

  beforeEach(() => {
    repository = {
      index: createMock().mockResolvedValue([]),
      updateSetting: createMock().mockResolvedValue(undefined),
    };
    cache = {
      get: createMock().mockResolvedValue(null),
      set: createMock().mockResolvedValue(undefined),
      delete: createMock().mockResolvedValue(undefined),
    };
    service = new SettingService(repository as never, cache as never);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('delegates setting queries with pagination and filter', async () => {
    const settings: { name: SettingsEnum; value: string[] }[] = [
      { name: SettingsEnum.WHITELIST_IPS, value: ['127.0.0.1'] },
    ];
    repository.index.mockResolvedValue(settings);

    await expect(
      service.index(2, 10, SettingsEnum.WHITELIST_IPS),
    ).resolves.toBe(settings);
    expect(repository.index).toHaveBeenCalledWith(
      2,
      10,
      SettingsEnum.WHITELIST_IPS,
    );
  });

  it('updates the setting and invalidates cached context', async () => {
    await service.updateSetting(SettingsEnum.WHITELIST_IPS, ['192.0.2.1']);

    expect(repository.updateSetting).toHaveBeenCalledWith(
      SettingsEnum.WHITELIST_IPS,
      ['192.0.2.1'],
    );
    expect(cache.delete).toHaveBeenCalledWith('settings:context');
  });

  it('returns a valid cached context without querying settings', async () => {
    const context: {
      whitelist_ips: string[];
      start_time: string;
      end_time: string;
    } = {
      whitelist_ips: ['127.0.0.1'],
      start_time: '09:00',
      end_time: '17:00',
    };
    cache.get.mockResolvedValue(JSON.stringify(context));

    await expect(service.getContext()).resolves.toEqual(context);
    expect(repository.index).not.toHaveBeenCalled();
  });

  it('rebuilds context when cached JSON is invalid', async () => {
    cache.get.mockResolvedValue('{invalid');
    repository.index.mockResolvedValue([
      { name: SettingsEnum.WHITELIST_IPS, value: ['192.0.2.1'] },
      { name: SettingsEnum.WORK_START_TIME, value: ['08:30'] },
      { name: SettingsEnum.WORK_END_TIME, value: ['18:00'] },
    ]);

    await expect(service.getContext()).resolves.toEqual({
      whitelist_ips: ['192.0.2.1'],
      start_time: '08:30',
      end_time: '18:00',
    });
    expect(cache.delete).toHaveBeenCalledWith('settings:context');
    expect(cache.set).toHaveBeenCalledWith(
      'settings:context',
      300,
      expect.objectContaining({ whitelist_ips: ['192.0.2.1'] }),
    );
  });

  it('normalizes mapped loopback IPs and allows access in the configured window', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T10:00:00'));
    cache.get.mockResolvedValue(
      JSON.stringify({
        whitelist_ips: ['127.0.0.1'],
        start_time: '09:00',
        end_time: '17:00',
      }),
    );

    await expect(
      service.isValidContextAccess('::ffff:127.0.0.1'),
    ).resolves.toBe(true);
  });

  it('reports both network and work-hour violations', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T20:00:00'));
    cache.get.mockResolvedValue(
      JSON.stringify({
        whitelist_ips: ['192.0.2.1'],
        start_time: '09:00',
        end_time: '17:00',
      }),
    );

    await expect(service.isValidContextAccess('198.51.100.2')).resolves.toEqual(
      [
        ContextAccessError.FORBIDDEN_NETWORK,
        ContextAccessError.FORBIDDEN_WORK_HOURS,
      ],
    );
  });
});
