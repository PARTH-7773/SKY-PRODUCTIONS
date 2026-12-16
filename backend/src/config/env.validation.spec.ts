import { validateEnv } from './env.validation';

const base = {
  DATABASE_URL: 'postgresql://user:password@localhost:5432/sky_test',
};

describe('validateEnv', () => {
  it('applies development defaults', () => {
    const env = validateEnv(base);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.THROTTLE_LIMIT).toBe(100);
    expect(env.SWAGGER_ENABLED).toBe(true);
  });

  it('requires DATABASE_URL', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('parses explicit booleans and numbers', () => {
    const env = validateEnv({
      ...base,
      NODE_ENV: 'test',
      PORT: '4100',
      SWAGGER_ENABLED: 'false',
    });

    expect(env.NODE_ENV).toBe('test');
    expect(env.PORT).toBe(4100);
    expect(env.SWAGGER_ENABLED).toBe(false);
  });

  it('requires JWT secrets in production', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'production' })).toThrow(/JWT_ACCESS_SECRET/);

    const env = validateEnv({
      ...base,
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: 'a'.repeat(48),
      JWT_REFRESH_SECRET: 'r'.repeat(48),
    });
    expect(env.NODE_ENV).toBe('production');
  });

  it('rejects short JWT secrets when provided', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'too-short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('rejects an invalid frontend URL', () => {
    expect(() => validateEnv({ ...base, FRONTEND_URL: 'not-a-url' })).toThrow(/FRONTEND_URL/);
  });
});
