export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessBody<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiPaginatedBody<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  code: string;
  errors?: FieldError[];
  requestId?: string;
}

/** Return from a controller to send `{ success, message, data }`. */
export class ApiResult<T> {
  constructor(
    public readonly data: T,
    public readonly message?: string,
  ) {}
}

/** Return from a controller to send the paginated envelope. */
export class PaginatedResult<T> {
  constructor(
    public readonly data: T[],
    public readonly meta: PaginationMeta,
  ) {}
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}
