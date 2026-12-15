import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../decorators/auth.decorators';

export const IS_AN_MCP_TOOL_KEY: string = 'isAnMcpTool';
export const IsAnMcpTool = (isAnMcpTool = false) =>
  SetMetadata(IS_AN_MCP_TOOL_KEY, isAnMcpTool);

interface AuthenticatedRequest {
  user?: AuthenticatedUser;
}

@Injectable()
export class IsAnMcpToolGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isAnMcpTool: boolean =
      this.reflector.getAllAndOverride<boolean>(IS_AN_MCP_TOOL_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false; // default to false if not set
    const request: AuthenticatedRequest = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    if (request.user?.ai_agent === true) {
      if (request.user?.ai_agent !== isAnMcpTool) {
        throw new ForbiddenException(
          'This endpoint is not accessible for ai agents',
        );
      }
    }

    return true;
  }
}
