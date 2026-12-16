// Test environment defaults. Real .env values, when present, are not overridden
// by ConfigModule, but these keep CI and a fresh clone runnable.
process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://test:test@localhost:5432/sky_test';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ?? 'test-access-secret-'.padEnd(48, 'a');
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'test-refresh-secret-'.padEnd(48, 'r');

// Jest 29's node environment does not expose the Node 24 web globals that
// Nest 12 touches at import time (redact util enumerates Headers/FormData).
const globalScope = globalThis as Record<string, unknown>;

if (typeof globalScope.Headers === 'undefined') {
  globalScope.Headers = class Headers {
    private readonly values = new Map<string, string>();

    constructor(init?: Iterable<readonly [string, string]> | Record<string, string>) {
      if (!init) return;
      const entries =
        Symbol.iterator in Object(init)
          ? (init as Iterable<readonly [string, string]>)
          : Object.entries(init);
      for (const [key, value] of entries) {
        this.values.set(key.toLowerCase(), String(value));
      }
    }

    get(key: string): string | null {
      return this.values.get(key.toLowerCase()) ?? null;
    }

    has(key: string): boolean {
      return this.values.has(key.toLowerCase());
    }

    set(key: string, value: string): void {
      this.values.set(key.toLowerCase(), String(value));
    }

    append(key: string, value: string): void {
      const normalized = key.toLowerCase();
      const existing = this.values.get(normalized);
      this.values.set(normalized, existing === undefined ? String(value) : `${existing}, ${value}`);
    }

    delete(key: string): boolean {
      return this.values.delete(key.toLowerCase());
    }

    entries(): IterableIterator<[string, string]> {
      return this.values.entries();
    }

    [Symbol.iterator](): IterableIterator<[string, string]> {
      return this.values.entries();
    }
  };
}

if (typeof globalScope.FormData === 'undefined') {
  globalScope.FormData = class FormData {};
}
