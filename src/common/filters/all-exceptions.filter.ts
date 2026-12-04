import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface RequestWithId extends Request {
  requestId?: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload = this.buildErrorPayload(exception, status);
    const requestId = request.requestId ?? request.headers['x-request-id'];

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        JSON.stringify({
          requestId,
          method: request.method,
          path: request.url,
          statusCode: status,
          message: payload.message,
        }),
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(
        JSON.stringify({
          requestId,
          method: request.method,
          path: request.url,
          statusCode: status,
          code: payload.code,
          message: payload.message,
        }),
      );
    }

    response.status(status).json({
      statusCode: status,
      ...(payload.code ? { code: payload.code } : {}),
      message: payload.message,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...(requestId ? { requestId } : {}),
    });
  }

  private buildErrorPayload(
    exception: unknown,
    status: number,
  ): { message: string | string[]; code?: string } {
    if (!(exception instanceof HttpException)) {
      return { message: 'Internal server error' };
    }

    const res = exception.getResponse();
    if (typeof res === 'string') {
      return { message: res };
    }

    if (typeof res === 'object' && res !== null) {
      const record = res as Record<string, unknown>;
      const message =
        typeof record.message === 'string' || Array.isArray(record.message)
          ? (record.message as string | string[])
          : exception.message;
      const code = typeof record.code === 'string' ? record.code : undefined;
      return { message, code };
    }

    return {
      message:
        status >= HttpStatus.INTERNAL_SERVER_ERROR
          ? 'Internal server error'
          : exception.message,
    };
  }
}
