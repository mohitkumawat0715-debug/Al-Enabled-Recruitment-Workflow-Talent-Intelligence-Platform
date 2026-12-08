import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL');
    } catch (err) {
      this.logger.warn(
        `PostgreSQL not reachable on startup (${err instanceof Error ? err.message : String(err)}). API will still start; configure a live DATABASE_URL (e.g., free Neon/Supabase) for DB queries.`,
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
