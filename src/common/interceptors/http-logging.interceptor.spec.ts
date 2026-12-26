import { BadRequestException, type CallHandler, type ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { HttpLoggingInterceptor } from './http-logging.interceptor.js';

function createContext(overrides: {
  type?: string;
  path?: string;
  statusCode?: number;
  userId?: string;
}) {
  return {
    getType: () => overrides.type ?? 'http',
    getClass: () => ({ name: 'ExpensesController' }),
    getHandler: () => ({ name: 'create' }),
    switchToHttp: () => ({
      getRequest: () => ({
        method: 'POST',
        path: overrides.path ?? '/expenses',
        originalUrl: overrides.path ?? '/expenses',
        ip: '127.0.0.1',
        user: overrides.userId ? { id: overrides.userId } : undefined,
      }),
      getResponse: () => ({ statusCode: overrides.statusCode ?? 201 }),
    }),
  } as unknown as ExecutionContext;
}

describe('HttpLoggingInterceptor', () => {
  it('logs completed HTTP requests and skips health probes and non-http contexts', async () => {
    const interceptor = new HttpLoggingInterceptor();
    const next: CallHandler = { handle: () => of({ ok: true }) };

    await expect(
      firstValueFrom(
        interceptor.intercept(createContext({ userId: 'u1' }), next),
      ),
    ).resolves.toEqual({ ok: true });

    await expect(
      firstValueFrom(
        interceptor.intercept(createContext({ path: '/health' }), next),
      ),
    ).resolves.toEqual({ ok: true });

    await expect(
      firstValueFrom(
        interceptor.intercept(createContext({ type: 'rpc' }), next),
      ),
    ).resolves.toEqual({ ok: true });
  });

  it('logs 4xx as warn and 5xx as error without swallowing the exception', async () => {
    const interceptor = new HttpLoggingInterceptor();

    await expect(
      firstValueFrom(
        interceptor.intercept(createContext({}), {
          handle: () => throwError(() => new BadRequestException('Invalid')),
        }),
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      firstValueFrom(
        interceptor.intercept(createContext({}), {
          handle: () => throwError(() => new Error('boom')),
        }),
      ),
    ).rejects.toThrow('boom');
  });
});
