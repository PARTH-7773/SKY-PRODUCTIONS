import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI configuration (replaces the deprecated package.json#prisma block).
 *
 * - The application connects through the pooled DATABASE_URL at runtime.
 * - Migrations should use DIRECT_URL once the owner supplies it; until then the
 *   CLI falls back to DATABASE_URL so `prisma validate`/`generate` still work.
 */
const directUrl = process.env.DIRECT_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
    ...(directUrl ? { directUrl } : {}),
  },
});
