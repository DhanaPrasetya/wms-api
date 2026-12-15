import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { generateKeyPairSync } from 'node:crypto';
import argon2 from 'argon2';
import type { UserLoginData } from '../../users/domain/port/user.repository.port';
import type { AuthenticatedUser } from '../../../common/decorators/auth.decorators';
import type { JwtPayload } from './auth.service';
import { AuthService } from './auth.service';
import { createMock, type TestMock } from '../../../../test/helpers/jest-mock';

describe('AuthService', () => {
  let service: AuthService;
  let userService: {
    findByEmail: TestMock;
    findbyId: TestMock;
    changeUserPassword: TestMock;
  };
  let jwtService: { sign: TestMock };
  let cacheService: {
    set: TestMock;
    delete: TestMock;
    getUserDataFromRefreshToken: TestMock;
  };
  let originalPublicKey: string | undefined;

  beforeEach(() => {
    originalPublicKey = process.env.BASE64_PUBLIC_KEY;
    userService = {
      findByEmail: createMock(),
      findbyId: createMock(),
      changeUserPassword: createMock().mockResolvedValue(undefined),
    };
    jwtService = { sign: createMock().mockReturnValue('signed-access-token') };
    cacheService = {
      set: createMock().mockResolvedValue(undefined),
      delete: createMock().mockResolvedValue(undefined),
      getUserDataFromRefreshToken: createMock(),
    };
    service = new AuthService(
      userService as never,
      jwtService as never,
      cacheService as never,
    );
  });

  afterEach(() => {
    if (originalPublicKey === undefined) {
      delete process.env.BASE64_PUBLIC_KEY;
    } else {
      process.env.BASE64_PUBLIC_KEY = originalPublicKey;
    }
  });

  const createUser = async (
    overrides: Partial<UserLoginData> = {},
  ): Promise<UserLoginData> => ({
    id: 'user-1',
    email: 'user@example.com',
    name: 'Test User',
    role: 'Manager',
    password: await argon2.hash('correct-password'),
    is_active: true,
    created_at: new Date(),
    updated_at: null,
    deleted_at: null,
    ...overrides,
  });

  it('authenticates valid credentials, signs an access token, and caches refresh data', async () => {
    const user: UserLoginData = await createUser();
    userService.findByEmail.mockResolvedValue(user);

    const result: Awaited<ReturnType<AuthService['conventionalLogin']>> =
      await service.conventionalLogin(
      user.email,
      'correct-password',
    );

    expect(result.accessToken).toBe('signed-access-token');
    expect(result.refreshToken).toMatch(/^[A-Za-z0-9]{64}$/);
    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        id: user.id,
        name: user.name,
        role: user.role,
      }),
      { expiresIn: '15m' },
    );
    expect(cacheService.set).toHaveBeenCalledWith(
      `refresh:${result.refreshToken}`,
      259200,
      expect.objectContaining({ id: user.id }),
    );
    expect(cacheService.delete).toHaveBeenCalledWith(`re-log:${user.id}`);
  });

  it('rejects unknown and inactive login accounts', async () => {
    userService.findByEmail.mockResolvedValueOnce(null);
    await expect(
      service.conventionalLogin('missing@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    userService.findByEmail.mockResolvedValueOnce(
      await createUser({ is_active: false }),
    );
    await expect(
      service.conventionalLogin('user@example.com', 'correct-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an incorrect password', async () => {
    userService.findByEmail.mockResolvedValue(await createUser());

    await expect(
      service.conventionalLogin('user@example.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('checks OAuth eligibility and returns false when the account is missing', async () => {
    userService.findByEmail.mockResolvedValueOnce(
      await createUser({ is_active: false }),
    );
    await expect(service.isValidOauthLogin('user@example.com')).resolves.toBe(
      false,
    );

    userService.findByEmail.mockRejectedValueOnce(
      new NotFoundException('User not found'),
    );
    await expect(
      service.isValidOauthLogin('missing@example.com'),
    ).resolves.toBe(false);
  });

  it('propagates unexpected OAuth lookup errors', async () => {
    const error: Error = new Error('repository unavailable');
    userService.findByEmail.mockRejectedValue(error);

    await expect(service.isValidOauthLogin('user@example.com')).rejects.toBe(
      error,
    );
  });

  it('blacklists the access token on logout and rotates a supplied refresh token', async () => {
    const user: AuthenticatedUser = {
      sub: 'user-1',
      name: 'Test User',
      role: 'Manager',
      jti: 'token-id',
      exp: Math.floor(Date.now() / 1000) + 60,
    };

    await service.logout(user, 'old-refresh-token');

    expect(cacheService.set).toHaveBeenCalledWith(
      'blacklist:token-id',
      expect.any(Number),
      'blacklisted',
    );
    expect(cacheService.delete).toHaveBeenCalledWith(
      'refresh:old-refresh-token',
    );
    expect(cacheService.set).toHaveBeenCalledWith(
      'rotate:old-refresh-token',
      259200,
      user,
    );
  });

  it('does not rotate a refresh token when logout receives none', async () => {
    const user: AuthenticatedUser = {
      sub: 'user-1',
      name: 'Test User',
      role: 'Manager',
      jti: 'token-id',
      exp: Math.floor(Date.now() / 1000) + 60,
    };

    await service.logout(user);

    expect(cacheService.set).toHaveBeenCalledTimes(1);
    expect(cacheService.delete).not.toHaveBeenCalled();
  });

  it('rejects rotated and unknown refresh tokens', async () => {
    const rotatedPayload: JwtPayload = {
      id: 'user-1',
      name: 'Test User',
      role: 'Manager',
      jti: 'token-id',
    };
    cacheService.getUserDataFromRefreshToken
      .mockResolvedValueOnce(rotatedPayload)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);

    await expect(service.refreshingToken('rotated-token')).rejects.toThrow(
      'Refresh token has been rotated, please re-login',
    );
    expect(cacheService.set).toHaveBeenCalledWith(
      're-log:user-1',
      259200,
      're-log',
    );

    await expect(
      service.refreshingToken('unknown-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotates a valid refresh token and signs a new access token', async () => {
    const payload: JwtPayload = {
      id: 'user-1',
      name: 'Test User',
      role: 'Manager',
      jti: 'old-jti',
    };
    cacheService.getUserDataFromRefreshToken
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(payload);

    const result: Awaited<ReturnType<AuthService['refreshingToken']>> =
      await service.refreshingToken('old-refresh-token');

    expect(result.accessToken).toBe('signed-access-token');
    expect(result.refreshToken).toMatch(/^[A-Za-z0-9]{64}$/);
    expect(jwtService.sign).toHaveBeenCalledWith(payload, {
      expiresIn: '15m',
    });
    expect(cacheService.delete).toHaveBeenCalledWith(
      'refresh:old-refresh-token',
    );
    expect(cacheService.set).toHaveBeenCalledWith(
      'rotate:old-refresh-token',
      259200,
      payload,
    );
    expect(cacheService.set).toHaveBeenCalledWith(
      `refresh:${result.refreshToken}`,
      259200,
      payload,
    );
  });

  it('changes the password when the old password matches', async () => {
    const user: UserLoginData = await createUser();
    userService.findbyId.mockResolvedValue(user);

    await service.changePassword(
      { old_password: 'correct-password', new_password: 'new-password' },
      user.id,
    );

    expect(userService.changeUserPassword).toHaveBeenCalledWith(
      user.id,
      'new-password',
    );
  });

  it('rejects a password change when the old password is incorrect', async () => {
    userService.findbyId.mockResolvedValue(await createUser());

    await expect(
      service.changePassword(
        { old_password: 'wrong-password', new_password: 'new-password' },
        'user-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(userService.changeUserPassword).not.toHaveBeenCalled();
  });

  it('returns a JWKS representation of the configured public key', async () => {
    const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    process.env.BASE64_PUBLIC_KEY = Buffer.from(
      publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    ).toString('base64');

    const result: Awaited<ReturnType<AuthService['getJwks']>> =
      await service.getJwks();

    expect(result.keys).toHaveLength(1);
    expect(result.keys[0]).toEqual(
      expect.objectContaining({
        kid: expect.any(String),
        use: 'sig',
        alg: 'RS256',
      }),
    );
  });

  it('requires a configured public key for JWKS generation', async () => {
    delete process.env.BASE64_PUBLIC_KEY;

    await expect(service.getJwks()).rejects.toThrow(
      'BASE64_PUBLIC_KEY is not configured',
    );
  });

  it('rejects unverified or inactive Google profiles', async () => {
    await expect(
      service.findOrCreateFromGoogle({
        email: 'user@example.com',
        emailVerified: false,
      } as never),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    userService.findByEmail.mockResolvedValue(
      await createUser({ is_active: false }),
    );
    await expect(
      service.findOrCreateFromGoogle({
        email: 'user@example.com',
        emailVerified: true,
      } as never),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    userService.findByEmail.mockResolvedValue(await createUser());
    await expect(
      service.findOrCreateFromGoogle({
        email: 'user@example.com',
        emailVerified: true,
      } as never),
    ).resolves.toBe('user-1');
  });
});
