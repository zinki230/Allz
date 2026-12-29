import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import Joi from 'joi';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { OrdersModule } from './modules/orders/orders.module';
import { AddressesModule } from './modules/addresses/addresses.module';
import { HealthController } from './modules/health/health.controller';
import { OperationsModule } from './modules/operations/operations.module';
import { CartsModule } from './modules/carts/carts.module';
import { SettingsModule } from './modules/settings/settings.module';

const envFile = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')].find(
  existsSync,
);
if (envFile) dotenv.config({ path: envFile });

const infrastructureModules = [
  PrismaModule,
  ...(process.env.SKIP_INFRASTRUCTURE_CONNECTIONS === 'true'
    ? []
    : [
        BullModule.forRoot({
          connection: (() => {
            const redis = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
            return {
              host: redis.hostname,
              port: Number(redis.port || 6379),
              ...(redis.password ? { password: decodeURIComponent(redis.password) } : {}),
            };
          })(),
        }),
      ]),
];
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().port().default(4000),
        JWT_ACCESS_SECRET: Joi.string().min(32).required(),
        JWT_REFRESH_SECRET: Joi.string().min(32).required(),
        JWT_ACCESS_TTL: Joi.string().default('15m'),
        JWT_REFRESH_TTL: Joi.string().default('7d'),
        WHATSAPP_BUSINESS_NUMBER: Joi.string()
          .pattern(/^[+0-9 ]{8,20}$/)
          .allow('')
          .optional(),
        WHATSAPP_ACCESS_TOKEN: Joi.string().allow('').optional(),
        WHATSAPP_PHONE_NUMBER_ID: Joi.string().allow('').optional(),
        WHATSAPP_GRAPH_API_VERSION: Joi.string().default('v27.0'),
        WHATSAPP_INVOICE_TEMPLATE: Joi.string().allow('').optional(),
        WHATSAPP_INVOICE_TEMPLATE_LANGUAGE: Joi.string().default('fr'),
        INITIAL_ADMIN_EMAIL: Joi.string().email().optional(),
        DATABASE_URL: Joi.string().uri().required(),
        REDIS_URL: Joi.string().uri().default('redis://localhost:6379'),
        CORS_ORIGINS: Joi.string().default('http://localhost:3000'),
        GOOGLE_CLIENT_ID: Joi.string().allow('').optional(),
        RESEND_API_KEY: Joi.string().allow('').optional(),
        EMAIL_FROM: Joi.string().email().allow('').optional(),
      }),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            "req.headers['set-cookie']",
            "res.headers['set-cookie']",
            'headers.authorization',
            'headers.cookie',
          ],
          censor: '[REDACTED]',
        },
      },
    }),
    AuthModule,
    CatalogModule,
    OrdersModule,
    AddressesModule,
    CartsModule,
    SettingsModule,
    OperationsModule,
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    ...infrastructureModules,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
