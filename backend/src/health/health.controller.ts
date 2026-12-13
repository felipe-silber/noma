import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Saúde do serviço, para o host saber se a instância está pronta.
 *
 * Confere o banco de propósito: um processo de pé que não alcança o Postgres
 * não atende ninguém, e o host precisa saber disso para não mandar tráfego
 * para ele. Fora do limite de requisições porque o host pergunta a cada
 * poucos segundos.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Public()
  @SkipThrottle()
  @ApiOperation({ summary: 'Saúde do serviço e do banco' })
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException({ status: 'database_unreachable' });
    }
  }
}
