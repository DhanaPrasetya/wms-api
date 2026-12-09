import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { UnauthorizedException, ForbiddenException } from '@nestjs/common';
import type { JwtPayload } from '../../application/auth.service';
import type { AuthenticatedUser } from '../../../../common/decorators/auth.decorators';
import { CacheService } from '../../../../cache/application/cache.service';
import { SettingService } from '../../../settings/application/setting.service';
import { UserRolesEnum } from '../../../../enums/userRoles';
import { ContextAccessError } from '../../../../enums/contextAccess';
import { ActivityLogsService } from '../../../activity_logs/application/activity-logs.service';
import { ActivityLogsOperationEnum } from '../../../../enums/activityLogsOperation';

function getPublicKey(): string {
  const encodedPublicKey: string | undefined = process.env.BASE64_PUBLIC_KEY;

  if (!encodedPublicKey) {
    throw new Error('PUBLIC_KEY is not configured');
  }

  return Buffer.from(encodedPublicKey, 'base64').toString('utf8');
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly cacheService: CacheService,
    private readonly settingsService: SettingService,
    private readonly activityLogsService: ActivityLogsService,
  ) {
    super({
      jwtFromRequest: (req: Request) =>
        req.cookies?.['accessToken'] ||
        req.headers['authorization']?.replace('Bearer ', '') || // Fallback to Authorization header if cookie is not present to facilitate mcp server
        null,
      secretOrKey: getPublicKey(),
      algorithms: ['RS256'],
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    payload: JwtPayload,
  ): Promise<AuthenticatedUser> {
    if (!payload) {
      throw new UnauthorizedException();
    }

    // const isValidContext: boolean | string[] =
    //   await this.settingsService.isValidContextAccess(req.ip!);

    // if (typeof isValidContext === 'object' && Array.isArray(isValidContext)) {
    //   // Check if isValidContext is an array of strings
    //   if (payload.role !== UserRolesEnum.ROOT_ADMIN) {
    //     // Only allow ROOT_ADMIN to bypass work context access restrictions
    //     throw new ForbiddenException(isValidContext);
    //   }
    //   if (isValidContext.includes(ContextAccessError.FORBIDDEN_NETWORK)) {
    //     // If the error is related to network access, throw ForbiddenException regardless of role
    //     throw new ForbiddenException(isValidContext);
    //   }
    // }

    const blacklistedToken: string | null | object =
      await this.cacheService.get(`blacklist:${payload.jti}`);

    if (blacklistedToken) {
      throw new UnauthorizedException('Token has been blacklisted');
    }

    const reLogToken: string | null | object = await this.cacheService.get(
      `re-log:${payload.id}`,
    );

    if (reLogToken) {
      throw new UnauthorizedException(
        'Token has been rotated, please re-login',
      );
    }

    await this.activityLogsService.createLog({
      userId: payload.id,
      operation: ActivityLogsOperationEnum.LOGIN,
      aiAgent: false,
      description: `User ${payload.name} logged in`,
    });

    return {
      id: payload.id,
      name: payload.name,
      role: payload.role,
      ai_agent: payload.ai_agent,
      jti: payload.jti,
      iat: payload.iat,
      exp: payload.exp,
    };
  }
}
