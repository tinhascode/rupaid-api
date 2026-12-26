import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { type Observable, tap } from 'rxjs';

interface AuthenticatedRequest extends Request {
  user?: { id?: string };
}

const IGNORED_PATHS = new Set(['/health', '/ready']);

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(HttpLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();

    if (IGNORED_PATHS.has(request.path)) {
      return next.handle();
    }

    const startedAt = Date.now();
    const { method, originalUrl, ip } = request;
    const controller = context.getClass().name;
    const handler = context.getHandler().name;

    this.logger.debug('Incoming HTTP request', {
      method,
      url: originalUrl,
      controller,
      handler,
      userId: request.user?.id ?? 'anonymous',
      ip,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log('HTTP request completed', {
            method,
            url: originalUrl,
            controller,
            handler,
            statusCode: response.statusCode,
            durationMs,
            userId: request.user?.id ?? 'anonymous',
          });
        },
        error: (error: unknown) => {
          const durationMs = Date.now() - startedAt;
          const statusCode =
            typeof (error as { getStatus?: () => number })?.getStatus === 'function'
              ? (error as { getStatus: () => number }).getStatus()
              : 500;
          const meta = {
            method,
            url: originalUrl,
            controller,
            handler,
            statusCode,
            durationMs,
            userId: request.user?.id ?? 'anonymous',
          };

          if (statusCode >= 500) {
            this.logger.error('HTTP request failed', meta);
          } else {
            this.logger.warn('HTTP request rejected', meta);
          }
        },
      }),
    );
  }
}
