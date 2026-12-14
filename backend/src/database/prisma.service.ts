import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    const isDevelopment = config.get<string>('NODE_ENV') === 'development';

    super({
      datasources: {
        db: { url: config.getOrThrow<string>('DATABASE_URL') },
      },
      log: isDevelopment
        ? (['warn', 'error'] satisfies Prisma.LogLevel[])
        : (['error'] satisfies Prisma.LogLevel[]),
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('Database connection established');
    } catch (error) {
      // Keep the process alive so /health/ready can report the outage and the
      // connection can recover without a restart.
      this.logger.error(
        'Initial database connection failed; readiness will report unavailable',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Lightweight readiness probe. Never throws, so health endpoints can answer
   * with a deterministic status code instead of an exception page.
   */
  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      this.logger.error(
        'Database readiness check failed',
        error instanceof Error ? error.stack : undefined,
      );
      return false;
    }
  }
}
