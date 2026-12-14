import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

import type { ApiErrorBody, FieldError } from '../http/api-response';

type RequestWithId = Request & { requestId?: string };

function codeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'RATE_LIMITED';
    case HttpStatus.SERVICE_UNAVAILABLE:
      return 'SERVICE_UNAVAILABLE';
    default:
      return 'INTERNAL_ERROR';
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Something went wrong. Please try again.';
    let errors: FieldError[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = codeForStatus(status);
      const body = exception.getResponse();

      if (typeof body === 'string') {
        message = body;
      } else if (body !== null && typeof body === 'object') {
        const record = body as Record<string, unknown>;

        if (typeof record.code === 'string') {
          code = record.code;
        }
        if (record.errors !== undefined) {
          errors = record.errors as FieldError[];
        }

        const rawMessage = record.message;
        if (Array.isArray(rawMessage)) {
          message = 'Validation failed';
          errors ??= rawMessage.map((item) => ({
            field: '',
            message: String(item),
          }));
        } else if (typeof rawMessage === 'string') {
          message = rawMessage;
        } else {
          message = exception.message;
        }
      } else {
        message = exception.message;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          code = 'CONFLICT';
          message = 'A record with the same unique value already exists.';
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          code = 'NOT_FOUND';
          message = 'The requested record was not found.';
          break;
        case 'P2003':
        case 'P2014':
          status = HttpStatus.CONFLICT;
          code = 'CONFLICT';
          message = 'The operation conflicts with a related record.';
          break;
        default:
          this.logger.error(
            `Prisma error ${exception.code} on ${request.method} ${request.url}`,
            exception.stack,
          );
      }
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      code = 'VALIDATION_ERROR';
      message = 'Invalid request data.';
    } else {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    if (status >= 500 && !(exception instanceof HttpException)) {
      // Keep internal failure details out of the response payload.
      message =
        status === HttpStatus.SERVICE_UNAVAILABLE
          ? 'Service temporarily unavailable.'
          : 'Something went wrong. Please try again.';
    }

    const body: ApiErrorBody = {
      success: false,
      message,
      code,
      requestId: request.requestId,
    };
    if (errors !== undefined) {
      body.errors = errors;
    }

    response.status(status).json(body);
  }
}
