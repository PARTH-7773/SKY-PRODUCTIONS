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
export function percentOfPaise(amountPaise: bigint, percentHundredths: number): bigint {
  if (!Number.isSafeInteger(percentHundredths)) {
    throw new RangeError('percentHundredths must be a safe integer');
  }

  return roundHalfUpDiv(amountPaise * BigInt(percentHundredths), PERCENT_SCALE);
}

const DECIMAL_RUPEES = /^([+-]?)(\d+)(?:\.(\d+))?$/;

/**
 * Converts a rupee value (form string or number) to exact paise.
 * Parsing the decimal text avoids `1.005 * 100` float artefacts. More than two
 * decimals are rounded half-up on the third digit.
 */
export function rupeesToPaise(rupees: number | string): bigint {
  if (typeof rupees === 'number' && !Number.isFinite(rupees)) {
    throw new RangeError('rupees must be a finite number');
  }

  const text = typeof rupees === 'number' ? rupees.toString() : rupees.trim();
  const match = DECIMAL_RUPEES.exec(text);

  if (!match) {
    throw new RangeError('rupees must be a plain decimal number');
  }

  const sign = match[1] === '-' ? -1n : 1n;
  const whole = BigInt(match[2]);
  const fraction = match[3] ?? '';
  const firstTwo = `${fraction}00`.slice(0, 2);

  let paise = whole * PAISE_PER_RUPEE + BigInt(firstTwo);
  if (fraction.length > 2 && Number(fraction[2]) >= 5) {
    paise += 1n;
  }

  return sign * paise;
}

/** Display-only conversion; never use the result for further arithmetic. */
export function paiseToRupees(paise: bigint): number {
  return Number(paise) / 100;
}

export function sumPaise(values: readonly bigint[]): bigint {
  return values.reduce((total, value) => total + value, 0n);
}
