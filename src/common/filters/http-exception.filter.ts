import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface AuthenticatedRequest extends Request {
  user?: { id?: string };
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<AuthenticatedRequest>();
    const meta = {
      method: request.method,
      url: request.originalUrl ?? request.url,
      userId: request.user?.id ?? 'anonymous',
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === 'string'
          ? payload
          : ((payload as { message?: string | string[] }).message ?? exception.message);

      if (status >= 500) {
        this.logger.error('HTTP exception', { ...meta, statusCode: status, message });
      } else if (status >= 400) {
        this.logger.warn('HTTP exception', { ...meta, statusCode: status, message });
      }

      if (typeof payload === 'string') {
        response.status(status).json({ statusCode: status, message: payload });
        return;
      }

      response.status(status).json(payload);
      return;
    }

    this.logger.error('Unhandled error', {
      ...meta,
      error: exception instanceof Error ? exception.message : String(exception),
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  }
}
