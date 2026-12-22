import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from './config/env.schema.js';

export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  const config = app.get(ConfigService<Env, true>);
  const originsRaw = config.get('CORS_ORIGINS', { infer: true });
  const origins = originsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length > 0) {
    app.enableCors({
      origin: origins,
      credentials: true,
    });
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Rupaid API')
    .setDescription('API pessoal de controle financeiro (salario, gastos por categoria e dashboard)')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, documentFactory);
}
