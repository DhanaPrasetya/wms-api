import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { jest } from '@jest/globals';
import type { ExecutionContext } from '@nestjs/common';
import { IsAnMcpToolGuard, IS_AN_MCP_TOOL_KEY } from './is-an-mcp-tool.guard';

describe('IsAnMcpToolGuard', () => {
  const getAllAndOverride: jest.Mock = jest.fn();
  const reflector: Reflector = { getAllAndOverride } as unknown as Reflector;
  const guard: IsAnMcpToolGuard = new IsAnMcpToolGuard(reflector);
  const handler: jest.Mock = jest.fn();
  const controller: jest.Mock = jest.fn();
  let user: { ai_agent?: boolean } | undefined;

  const createContext = (): ExecutionContext =>
    ({
      getHandler: () => handler,
      getClass: () => controller,
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defaults to non-MCP routes and allows matching user claims', () => {
    user = { ai_agent: false };
    getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(createContext())).toBe(true);
    expect(getAllAndOverride).toHaveBeenCalledWith(IS_AN_MCP_TOOL_KEY, [
      handler,
      controller,
    ]);
  });

  it('allows MCP tokens when the route requires them', () => {
    user = { ai_agent: true };
    getAllAndOverride.mockReturnValue(true);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('rejects a token whose ai_agent claim does not match the route', () => {
    user = { ai_agent: false };
    getAllAndOverride.mockReturnValue(true);

    expect(() => guard.canActivate(createContext())).toThrow(
      ForbiddenException,
    );
  });
});
