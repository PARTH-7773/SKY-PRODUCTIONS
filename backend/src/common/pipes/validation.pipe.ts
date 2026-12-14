import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

import type { FieldError } from '../http/api-response';

function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): FieldError[] {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    const own: FieldError[] = error.constraints
      ? Object.values(error.constraints).map((message) => ({
          field: path,
          message,
        }))
      : [];

    const children = error.children?.length
      ? flattenValidationErrors(error.children, path)
      : [];

    return [...own, ...children];
  });
}

/**
 * Global validation pipe: strips unknown fields, rejects non-whitelisted keys
 * and converts class-validator output into `{ field, message }` entries.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    exceptionFactory: (errors) =>
      new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: flattenValidationErrors(errors),
      }),
  });
}
