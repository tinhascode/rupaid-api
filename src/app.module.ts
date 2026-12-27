import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FileTemplateEngine, MailModule } from '@nestjs/mail';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { type Env, envSchema } from './config/env.schema.js';
import { resolveMailTransport } from './mail/mail.transport.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { InvestmentsModule } from './modules/investments/investments.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PaymentMethodsModule } from './modules/payment-methods/payment-methods.module.js';
import { RateLimitModule } from './modules/rate-limit/rate-limit.module.js';
import { SalariesModule } from './modules/salaries/salaries.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envSchema,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const useSsl = config.get('DATABASE_SSL', { infer: true });
        const timezone = config.get('TZ', { infer: true });
        return {
          type: 'postgres' as const,
          url: config.get('DATABASE_URL', { infer: true }),
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          extra: {
            options: `-c timezone=${timezone}`,
          },
          autoLoadEntities: true,
          synchronize: false,
        };
      },
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          ttl: config.get('JWT_TTL', { infer: true }),
          issuer: config.get('JWT_ISSUER', { infer: true }),
          audience: config.get('JWT_AUDIENCE', { infer: true }),
        },
        refreshToken: false,
      }),
    }),
    ScheduleModule.forRoot(),
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        transport: resolveMailTransport({
          MAIL_TRANSPORT: config.get('MAIL_TRANSPORT', { infer: true }),
          SMTP_URL: config.get('SMTP_URL', { infer: true }),
          SMTP_STARTTLS: config.get('SMTP_STARTTLS', { infer: true }),
          MAIL_DIRECTORY: config.get('MAIL_DIRECTORY', { infer: true }),
        }),
        templates: new FileTemplateEngine({
          dir: join(import.meta.dirname, 'mail/templates'),
          layout: 'layout',
          cache: config.get('NODE_ENV', { infer: true }) === 'production',
        }),
        from: config.get('MAIL_FROM', { infer: true }),
      }),
    }),
    RateLimitModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    PaymentMethodsModule,
    SalariesModule,
    ExpensesModule,
    DashboardModule,
    InvestmentsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
