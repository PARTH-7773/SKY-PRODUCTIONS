/**
 * Integer money helpers. All amounts are bigint PAISE.
 * Percentages are passed as hundredths of a percent (18.00% -> 1800) to stay
 * in integer arithmetic; no floating-point maths touches a stored amount.
 */

export const PAISE_PER_RUPEE = 100n;
/** 100% expressed in hundredths of a percent. */
export const PERCENT_SCALE = 10_000n;

/** Divides with round-half-away-from-zero. Denominator must be positive. */
export function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new RangeError('denominator must be greater than zero');
  }

  const negative = numerator < 0n;
  const absolute = negative ? -numerator : numerator;
  const quotient = (absolute + denominator / 2n) / denominator;

  return negative ? -quotient : quotient;
}

/** `amountPaise × percent` where percent is e.g. 1800 for 18.00%. */
export function percentOfPaise(
  amountPaise: bigint,
  percentHundredths: number,
): bigint {
  if (!Number.isSafeInteger(percentHundredths)) {
    throw new RangeError('percentHundredths must be a safe integer');
  }

  return roundHalfUpDiv(
    amountPaise * BigInt(percentHundredths),
    PERCENT_SCALE,
  );
}

/** Converts a rupee number (form input) to exact paise. */
export function rupeesToPaise(rupees: number): bigint {
  if (!Number.isFinite(rupees)) {
    throw new RangeError('rupees must be a finite number');
  }

  const paise = Math.round(rupees * 100);
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError('rupees is outside the safe range');
  }

  return BigInt(paise);
}

/** Display-only conversion; never use the result for further arithmetic. */
export function paiseToRupees(paise: bigint): number {
  return Number(paise) / 100;
}

export function sumPaise(values: readonly bigint[]): bigint {
  return values.reduce((total, value) => total + value, 0n);
}
