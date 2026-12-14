import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../modules/auth/infrastructure/passport/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorators';
import { UserThrottlerGuard } from '../guards/user-throttler.guard';
import {
  IsAnMcpTool,
  IsAnMcpToolGuard,
} from '../guards/is-an-mcp-tool.guard';

export interface AuthenticatedUser {
  id: string;
  name: string;
  role: string;
  jti: string;
  ai_agent: boolean; // Indicates if the token is for an AI agent
  iat?: number;
  exp?: number;
}

interface AuthenticatedRequest {
  user?: AuthenticatedUser;
}

interface AuthOptions {
  allowedRoles?: string[];
  isAnMcpTool?: boolean;
}

export const CurrentUser: ReturnType<typeof createParamDecorator> =
  createParamDecorator((data: unknown, context: ExecutionContext) => {
    const request: AuthenticatedRequest = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    const property: keyof AuthenticatedUser | undefined =
      typeof data === 'string' ? (data as keyof AuthenticatedUser) : undefined;

    return property ? request.user?.[property] : request.user;
  });

export function Auth({
  allowedRoles = [],
  isAnMcpTool = false,
}: AuthOptions = {}) {
  return applyDecorators(
    Roles(...allowedRoles),
    UseGuards(
      JwtAuthGuard,
      IsAnMcpToolGuard,
      RolesGuard,
      UserThrottlerGuard,
    ),
    IsAnMcpTool(isAnMcpTool),
  );
}
