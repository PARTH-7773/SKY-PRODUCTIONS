import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

import {
  ApiPaginatedBody,
  ApiResult,
  ApiSuccessBody,
  PaginatedResult,
} from '../http/api-response';

/**
 * Normalises every successful controller return into the standard envelope so
 * the frontend never has to guess response shapes.
 */
@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, ApiSuccessBody<T> | ApiPaginatedBody<unknown>>
{
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessBody<T> | ApiPaginatedBody<unknown>> {
    return next.handle().pipe(
      map((payload: unknown): ApiSuccessBody<T> | ApiPaginatedBody<unknown> => {
        if (payload instanceof PaginatedResult) {
          return { success: true, data: payload.data, meta: payload.meta };
        }

        if (payload instanceof ApiResult) {
          const body: ApiSuccessBody<unknown> = {
            success: true,
            data: payload.data,
          };
          if (payload.message !== undefined) {
            body.message = payload.message;
          }
          return body as ApiSuccessBody<T>;
        }

        // Already-formed envelopes (e.g. streamed/file responses) pass through.
        if (
          payload !== null &&
          typeof payload === 'object' &&
          'success' in payload
        ) {
          return payload as ApiSuccessBody<T>;
        }

        return { success: true, data: (payload ?? null) as T };
      }),
    );
  }
}
