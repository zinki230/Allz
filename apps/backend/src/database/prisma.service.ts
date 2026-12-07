import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  }
  async onModuleInit() {
    if (process.env.SKIP_INFRASTRUCTURE_CONNECTIONS !== 'true') {
      await this.$connect();
    }
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
