import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
process.env.DATABASE_URL ??= 'postgresql://allz:local_only@127.0.0.1:5432/allz?schema=public';
process.env.REDIS_URL ??= 'redis://127.0.0.1:6379';
process.env.JWT_ACCESS_SECRET ??= 'local-openapi-only-access-secret-000000';
process.env.JWT_REFRESH_SECRET ??= 'local-openapi-only-refresh-secret-000000';
process.env.SKIP_INFRASTRUCTURE_CONNECTIONS = 'true';
const { AppModule } = createRequire(import.meta.url)('../dist/app.module.js');
console.log('Starting contract application');
const app = await NestFactory.create(AppModule, { logger: false });
console.log('Contract application ready');
await app.init();
app.setGlobalPrefix('api/v1');
const config = new DocumentBuilder().setTitle('Allz API').setVersion('1.0').addBearerAuth().build();
const document = SwaggerModule.createDocument(app, config);
await writeFile(
  new URL('../src/generated/openapi.json', import.meta.url),
  JSON.stringify(document, null, 2),
);
console.log('OpenAPI document written');
await app.close();
console.log('Contract application closed');
