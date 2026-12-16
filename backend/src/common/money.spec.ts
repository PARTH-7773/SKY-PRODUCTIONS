import { paiseToRupees, percentOfPaise, roundHalfUpDiv, rupeesToPaise, sumPaise } from './money';

describe('money helpers', () => {
  describe('rupeesToPaise', () => {
    it('converts whole and fractional rupees exactly', () => {
      expect(rupeesToPaise(1850)).toBe(185_000n);
      expect(rupeesToPaise(1850.5)).toBe(185_050n);
      expect(rupeesToPaise('1850.50')).toBe(185_050n);
      expect(rupeesToPaise('0.05')).toBe(5n);
      expect(rupeesToPaise(0)).toBe(0n);
    });

    it('avoids binary floating-point artefacts', () => {
      expect(rupeesToPaise(1.005)).toBe(101n);
      expect(rupeesToPaise(0.1 + 0.2)).toBe(30n);
    });

    it('rounds a third decimal half-up', () => {
      expect(rupeesToPaise('10.004')).toBe(1000n);
      expect(rupeesToPaise('10.005')).toBe(1001n);
      expect(rupeesToPaise('10.006')).toBe(1001n);
    });

    it('supports negatives and rejects malformed input', () => {
      expect(rupeesToPaise('-12.34')).toBe(-1234n);
      expect(() => rupeesToPaise('1,234')).toThrow(RangeError);
      expect(() => rupeesToPaise('abc')).toThrow(RangeError);
      expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
    });
  });

  describe('percentOfPaise', () => {
    it('computes GST-style percentages with integer paise', () => {
      expect(percentOfPaise(100_000n, 1800)).toBe(18_000n); // 18% of ₹1,000
      expect(percentOfPaise(5_000_000n, 500)).toBe(250_000n); // 5% of ₹50,000
      expect(percentOfPaise(0n, 1800)).toBe(0n);
    });

    it('rounds half-up on fractions of a paise', () => {
      expect(percentOfPaise(1n, 5000)).toBe(1n); // 0.5 paise -> 1
      expect(percentOfPaise(1n, 4999)).toBe(0n); // 0.4999 paise -> 0
      expect(percentOfPaise(-100_000n, 1800)).toBe(-18_000n);
    });

    it('rejects non-integer percentage hundredths', () => {
      expect(() => percentOfPaise(100n, 18.5)).toThrow(RangeError);
    });
  });

  describe('roundHalfUpDiv', () => {
    it('rounds away from zero at the half', () => {
      expect(roundHalfUpDiv(5n, 2n)).toBe(3n);
      expect(roundHalfUpDiv(-5n, 2n)).toBe(-3n);
      expect(roundHalfUpDiv(4n, 3n)).toBe(1n);
      expect(roundHalfUpDiv(5n, 3n)).toBe(2n);
    });

    it('rejects a non-positive denominator', () => {
      expect(() => roundHalfUpDiv(1n, 0n)).toThrow(RangeError);
    });
  });

  it('sums paise and converts only for display', () => {
    expect(sumPaise([100n, 250n, 3n])).toBe(353n);
    expect(paiseToRupees(123_456n)).toBe(1234.56);
  });
});
