import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../../users/application/user.service';
import { CacheService } from '../../../cache/application/cache.service';
import type { UserLoginData } from '../../users/domain/port/user.repository.port';
import argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedUser } from '../../../common/decorators/auth.decorators';
import { ChangePasswordDto } from '../infrastructure/http/dto/change-password.dto';
import { importSPKI, exportJWK } from 'jose';
import type { GoogleProfile } from './google-auth.service';
import { KEY_ID } from '../infrastructure/oidc/oidc.constant';

export interface JwtPayload {
  sub: string;
  name: string;
  role: string;
  jti: string; // Unique identifier for the JWT
  ai_agent: boolean; // Indicates if the token is for an AI agent
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export const kidUuid: string = KEY_ID;

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly cacheService: CacheService,
  ) {}

  private async verifyPassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return await argon2.verify(hashedPassword, plainPassword);
  }

  private async rotatingRefreshToken(
    oldRefreshToken: string,
    ttl: number,
    user: object | AuthenticatedUser,
  ): Promise<void> {
    await this.cacheService.delete(`refresh:${oldRefreshToken}`); // delete the old refresh token from the cache
    await this.cacheService.set(`rotate:${oldRefreshToken}`, ttl, user);
  }

  private async generateRefreshToken(): Promise<string> {
    const base62: string =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result: string = '';
    let length: number = 64; // Length of the refresh token
    for (let i: number = 0; i < length; i++) {
      result += base62.charAt(Math.floor(Math.random() * base62.length));
    }
    return result;
  }

  async conventionalLogin(
    email: string,
    password: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user: UserLoginData | null =
      await this.userService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.is_active) {
      throw new UnauthorizedException(
        'User account is inactive. Please contact support.',
      );
    }

    const isPasswordValid: boolean = await this.verifyPassword(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: JwtPayload = {
      // see 'auth.module.ts' for other properties of JwtPayload
      sub: user.id,
      name: user.name,
      role: user.role,
      ai_agent: false,
      jti: uuidv4(),
    };

    const accessToken: string = this.jwtService.sign(payload, {
      expiresIn: '15m', // Access token expires in 15 minutes
    });

    const refreshToken: string = await this.generateRefreshToken();

    await this.cacheService.set(
      `refresh:${refreshToken}`,
      3600 * 72, // 72 hours in seconds
      payload,
    );

    await this.cacheService.delete(`re-log:${payload.sub}`); // enable authentication for the user again if they were previously forced to re-login

    return { accessToken, refreshToken };
  }

  async isValidOauthLogin(email: string): Promise<boolean> {
    let user: UserLoginData;
    try {
      user = await this.userService.findByEmail(email);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return false;
      }

      throw error;
    }

    return user.is_active && !user.deleted_at;
  }

  async logout(user: AuthenticatedUser, refreshToken?: string): Promise<void> {
    const remainingTokenLifetime: number =
      user.exp! - Math.floor(Date.now() / 1000); // Calculate the remaining lifetime of the token in seconds

    await this.cacheService.set(
      // blacklist the access token in the cache with its remaining lifetime
      `blacklist:${user.jti}`,
      remainingTokenLifetime,
      'blacklisted',
    );

    if (refreshToken) {
      await this.rotatingRefreshToken(refreshToken, 3600 * 72, user); // rotate the refresh token if provided
    }
  }

  async refreshingToken(
    oldRefreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let userDataFromRotatedToken: JwtPayload | null =
      await this.cacheService.getUserDataFromRefreshToken(
        `rotate:${oldRefreshToken}`,
      );

    if (userDataFromRotatedToken) {
      // if the refresh token is rotated, force the user to re-login
      await this.cacheService.delete(`rotate:${oldRefreshToken}`);
      await this.cacheService.set(
        `re-log:${userDataFromRotatedToken.sub}`,
        3600 * 72,
        're-log',
      );

      throw new UnauthorizedException(
        'Refresh token has been rotated, please re-login',
      );
    }

    const userDataPayload: JwtPayload | null =
      await this.cacheService.getUserDataFromRefreshToken(
        `refresh:${oldRefreshToken}`,
      );

    if (!userDataPayload) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    userDataPayload.jti = uuidv4(); // generate a new unique identifier for the new access token

    const newAccessToken: string = this.jwtService.sign(
      userDataPayload as JwtPayload,
      { expiresIn: '15m' },
    );

    const newRefreshToken: string = await this.generateRefreshToken();

    await this.rotatingRefreshToken(
      oldRefreshToken,
      3600 * 72,
      userDataPayload,
    ); // rotate the old refresh token
    await this.cacheService.set(
      `refresh:${newRefreshToken}`,
      3600 * 72,
      userDataPayload,
    );

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  async changePassword(
    changePasswordDto: ChangePasswordDto,
    userId: string,
  ): Promise<void> {
    const userData: UserLoginData | null =
      await this.userService.findbyId(userId);

    const comparedPassword: boolean = await this.verifyPassword(
      changePasswordDto.old_password,
      userData!.password,
    );

    if (!comparedPassword) {
      throw new BadRequestException('Old password is mismatch !');
    }

    await this.userService.changeUserPassword(
      userId,
      changePasswordDto.new_password,
    );
  }

  async getJwks(): Promise<{ keys: object[] }> {
    let jwksCache: { keys: object[] } | null = null;

    const base64PublicKey: string | undefined = process.env.BASE64_PUBLIC_KEY;

    if (!base64PublicKey) {
      throw new Error('BASE64_PUBLIC_KEY is not configured');
    }

    const PUBLIC_KEY: string = Buffer.from(base64PublicKey, 'base64').toString(
      'utf8',
    );

    if (jwksCache) return jwksCache;

    // Import Public PEM into JOSE Key object
    const publicKeyObj: Awaited<ReturnType<typeof importSPKI>> =
      await importSPKI(PUBLIC_KEY, 'RS256');

    // Export to JWK format
    const jwk: Awaited<ReturnType<typeof exportJWK>> =
      await exportJWK(publicKeyObj);

    // Add required JWKS properties
    jwk.kid = KEY_ID;
    jwk.use = 'sig'; // Signature verification
    jwk.alg = 'RS256';

    jwksCache = { keys: [jwk] };
    return jwksCache;
  }

  async findOrCreateFromGoogle(profile: GoogleProfile): Promise<string> {
    if (!profile.emailVerified)
      throw new UnauthorizedException('Google email not verified');

    const user: UserLoginData = await this.userService.findByEmail(
      profile.email,
    );
    if (!user.is_active || user.deleted_at) {
      throw new UnauthorizedException(
        'Unauthorized: The account is inactive or deleted',
      );
    }

    return user.id;
  }
}
