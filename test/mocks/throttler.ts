import type { DynamicModule } from '@nestjs/common';
import { HttpException, HttpStatus } from '@nestjs/common';

export class ThrottlerException extends HttpException {
  constructor(message = 'Too Many Requests') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}

export function Throttle(_options: unknown): MethodDecorator & ClassDecorator {
  void _options;
  return () => undefined;
}

export function SkipThrottle(
  _options?: unknown,
): MethodDecorator & ClassDecorator {
  void _options;
  return () => undefined;
}

export class ThrottlerGuard {
  canActivate(): boolean {
    return true;
  }
}

export class ThrottlerModule {
  static forRoot(_options: unknown): DynamicModule {
    void _options;
    return { module: ThrottlerModule };
  }
}
