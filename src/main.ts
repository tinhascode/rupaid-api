import { ConsoleLogger, Logger, type LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { configureApp } from './app.configure.js';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';

function resolveLogLevels(level: string | undefined, isProd: boolean): LogLevel[] {
  const effective = level ?? (isProd ? 'log' : 'debug');
  switch (effective) {
    case 'debug':
      return ['debug', 'log', 'warn', 'error', 'fatal'];
    case 'warn':
      return ['warn', 'error', 'fatal'];
    case 'error':
      return ['error', 'fatal'];
    default:
      return ['log', 'warn', 'error', 'fatal'];
  }
}

async function bootstrap() {
  process.env.TZ ??= 'America/Sao_Paulo';
  const isProd = process.env.NODE_ENV === 'production';
  const logLevels = resolveLogLevels(process.env.LOG_LEVEL, isProd);

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      json: isProd,
      logLevels,
      redact: ['password', 'authorization', 'accessToken'],
    }),
  });

  app.set('trust proxy', 1);
  app.enableShutdownHooks();
  configureApp(app);

  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 15_000;

  const config = app.get(ConfigService<Env, true>);
  const port = config.get('PORT', { infer: true });

  await app.listen(port, '0.0.0.0');

  const logger = new Logger('Bootstrap');
  logger.log('Rupaid API started', {
    port,
    nodeEnv: config.get('NODE_ENV', { infer: true }),
    tz: config.get('TZ', { infer: true }),
    logLevel: config.get('LOG_LEVEL', { infer: true }),
  });
}

await bootstrap();
