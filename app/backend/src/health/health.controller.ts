import { Controller, Get, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { PrismaService } from '../database/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness probe' })
  @ApiOkResponse({ description: 'Process is running' })
  liveness(): { status: string; message: string; uptimeSeconds: number; timestamp: string } {
    return {
      status: 'ok',
      message: 'Backend server is running',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe (checks database connectivity)' })
  @ApiOkResponse({ description: 'Database is reachable' })
  @ApiResponse({ status: 503, description: 'Database is not reachable' })
  async readiness(): Promise<{ status: string; database: string }> {
    const healthy = await this.prisma.isHealthy();

    if (!healthy) {
      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database is not reachable',
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    return { status: 'ready', database: 'ok' };
  }
}
