import { randomUUID } from 'node:crypto';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import {
  BadRequestException,
  NotFoundException,
  type INestApplication,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { QueryFailedError } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.configure.js';
import { monthToFirstDay, previousMonth } from '../src/common/utils/month.js';
import { envSchema } from '../src/config/env.schema.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { JwtAuth } from '../src/modules/auth/jwt-auth.provider.js';
import { UsersRepository } from '../src/modules/auth/repositories/users.repository.js';
import { CategoriesController } from '../src/modules/categories/categories.controller.js';
import { CategoriesService } from '../src/modules/categories/categories.service.js';
import { CategoriesRepository } from '../src/modules/categories/repositories/categories.repository.js';
import { DashboardController } from '../src/modules/dashboard/dashboard.controller.js';
import { DashboardService } from '../src/modules/dashboard/dashboard.service.js';
import { DashboardRepository } from '../src/modules/dashboard/repositories/dashboard.repository.js';
import type { CreateExpenseDto } from '../src/modules/expenses/dto/create-expense.dto.js';
import type { ListExpensesQueryDto } from '../src/modules/expenses/dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from '../src/modules/expenses/dto/update-expense.dto.js';
import type {
  ExpenseRecurrence,
  ExpenseType,
} from '../src/modules/expenses/entities/expense.entity.js';
import { ExpensesController } from '../src/modules/expenses/expenses.controller.js';
import { ExpensesService } from '../src/modules/expenses/expenses.service.js';
import { expenseMonthImpact } from '../src/modules/expenses/recurrence.js';
import { ExpensesRepository } from '../src/modules/expenses/repositories/expenses.repository.js';
import { DatabaseHealthIndicator } from '../src/modules/health/database.health.js';
import { HealthModule } from '../src/modules/health/health.module.js';
import { InvestmentsController } from '../src/modules/investments/investments.controller.js';
import { InvestmentsService } from '../src/modules/investments/investments.service.js';
import { NotificationsController } from '../src/modules/notifications/notifications.controller.js';
import { NotificationsService } from '../src/modules/notifications/notifications.service.js';
import { PaymentMethodsController } from '../src/modules/payment-methods/payment-methods.controller.js';
import { PaymentMethodsService } from '../src/modules/payment-methods/payment-methods.service.js';
import { PaymentMethodsRepository } from '../src/modules/payment-methods/repositories/payment-methods.repository.js';
import { RateLimitModule } from '../src/modules/rate-limit/rate-limit.module.js';
import type { UpsertSalaryDto } from '../src/modules/salaries/dto/upsert-salary.dto.js';
import { SalariesRepository } from '../src/modules/salaries/repositories/salaries.repository.js';
import { SalariesController } from '../src/modules/salaries/salaries.controller.js';
import { SalariesService } from '../src/modules/salaries/salaries.service.js';
import { UsersController } from '../src/modules/users/users.controller.js';
import { UsersService } from '../src/modules/users/users.service.js';

function pgError(code: string) {
  return new QueryFailedError(
    'SQL',
    [],
    Object.assign(new Error(`pg ${code}`), { code }),
  );
}

interface SalaryRecord {
  id: string;
  userId: string;
  month: string;
  grossCents: number;
  netCents: number;
  createdAt: Date;
  updatedAt: Date;
}

interface CategoryRecord {
  id: string;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

interface PaymentMethodRecord {
  id: string;
  code: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ExpenseRecord {
  id: string;
  userId: string;
  description: string;
  amountCents: number;
  date: string;
  categoryId: string;
  category: CategoryRecord;
  paymentMethodId: string;
  paymentMethod: PaymentMethodRecord;
  type: ExpenseType;
  recurrence: ExpenseRecurrence;
  cancelledAt: string | null;
  createdAt: Date;
  updatedAt: Date;
}

describe('Rupaid API (E2E)', () => {
  let app: INestApplication;
  let token: string;

  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const foodCategoryId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const rentCategoryId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const pixMethodId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const debitMethodId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  const creditMethodId = '99999999-9999-4999-8999-999999999999';

  const salariesStore = new Map<string, SalaryRecord>();
  const categoriesStore = new Map<string, CategoryRecord>();
  const paymentMethodsStore = new Map<string, PaymentMethodRecord>();
  const expensesStore = new Map<string, ExpenseRecord>();
  const profile = {
    id: userId,
    email: 'owner@rupaid.local',
    cpf: null as string | null,
    phone: null as string | null,
    birthDate: null as string | null,
    notifyChannel: 'WHATSAPP' as 'WHATSAPP' | 'EMAIL' | 'BOTH',
    summaryFrequency: 'WEEKLY' as 'WEEKLY' | 'MONTHLY',
  };

  function salaryKey(ownerId: string, firstDay: string) {
    return `${ownerId}:${firstDay}`;
  }

  function seedCatalogs() {
    const now = new Date();
    categoriesStore.set(foodCategoryId, {
      id: foodCategoryId,
      name: 'Alimentacao',
      color: '#EF4444',
      createdAt: now,
      updatedAt: now,
    });
    categoriesStore.set(rentCategoryId, {
      id: rentCategoryId,
      name: 'Moradia',
      color: '#3B82F6',
      createdAt: now,
      updatedAt: now,
    });
    paymentMethodsStore.set(pixMethodId, {
      id: pixMethodId,
      code: 'PIX',
      name: 'Pix',
      createdAt: now,
      updatedAt: now,
    });
    paymentMethodsStore.set(debitMethodId, {
      id: debitMethodId,
      code: 'DEBIT',
      name: 'Debito',
      createdAt: now,
      updatedAt: now,
    });
    paymentMethodsStore.set(creditMethodId, {
      id: creditMethodId,
      code: 'CREDIT',
      name: 'Credito',
      createdAt: now,
      updatedAt: now,
    });
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL =
      'postgresql://test:test@localhost:5432/rupaid_test';
    process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters-long';
    process.env.JWT_TTL = '15m';
    process.env.JWT_ISSUER = 'rupaid-api';
    process.env.JWT_AUDIENCE = 'rupaid-client';
    process.env.THROTTLE_TTL_MS = '60000';
    process.env.THROTTLE_LIMIT = '100';
    process.env.CORS_ORIGINS = '';
    process.env.API_KEY_COINGECKO = 'test-coingecko-key';
    process.env.API_KEY_BRAPIDEV = 'test-brapi-key';
    process.env.EVOLUTION_API_BASE_URL = 'http://localhost:8081';
    process.env.EVOLUTION_API_KEY = 'test-evolution-key';
    process.env.EVOLUTION_INSTANCE = 'rupaid';

    const fastHasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await fastHasher.hash('secret123');

    const usersRepositoryStub = {
      findById: (id: string) =>
        Promise.resolve(
          id === userId ? { id: userId, email: 'owner@rupaid.local' } : null,
        ),
      findProfileById: (id: string) =>
        Promise.resolve(id === userId ? { ...profile } : null),
      listProfiles: () => Promise.resolve([{ ...profile }]),
      listProfilesByFrequency: (frequency: string) =>
        Promise.resolve(
          profile.summaryFrequency === frequency ? [{ ...profile }] : [],
        ),
      updateProfile: (
        id: string,
        changes: {
          cpf?: string | null;
          phone?: string | null;
          birthDate?: string | null;
          notifyChannel?: 'WHATSAPP' | 'EMAIL' | 'BOTH';
          summaryFrequency?: 'WEEKLY' | 'MONTHLY';
        },
      ) => {
        if (id !== userId) return Promise.resolve(null);
        Object.assign(profile, changes);
        return Promise.resolve({ ...profile });
      },
      findCredentialsByEmail: (email: string) =>
        Promise.resolve(
          email === 'owner@rupaid.local'
            ? { id: userId, email: 'owner@rupaid.local', passwordHash }
            : null,
        ),
      updatePasswordHash: () => Promise.resolve(),
    };

    const salariesRepositoryStub = {
      findByFirstDay: (ownerId: string, firstDay: string) =>
        Promise.resolve(
          salariesStore.get(salaryKey(ownerId, firstDay)) ?? null,
        ),
      findEffectiveByFirstDay: (ownerId: string, firstDay: string) => {
        const match = [...salariesStore.values()]
          .filter(
            (salary) => salary.userId === ownerId && salary.month <= firstDay,
          )
          .sort((a, b) => b.month.localeCompare(a.month))[0];
        return Promise.resolve(match ?? null);
      },
      listByUser: (ownerId: string) =>
        Promise.resolve(
          [...salariesStore.values()]
            .filter((salary) => salary.userId === ownerId)
            .sort((a, b) => b.month.localeCompare(a.month)),
        ),
      upsertByFirstDay: (
        ownerId: string,
        firstDay: string,
        dto: UpsertSalaryDto,
      ) => {
        const key = salaryKey(ownerId, firstDay);
        const existing = salariesStore.get(key);
        const now = new Date();
        const record: SalaryRecord = {
          id: existing?.id ?? randomUUID(),
          userId: ownerId,
          month: firstDay,
          grossCents: dto.grossCents,
          netCents: dto.netCents,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        salariesStore.set(key, record);
        return Promise.resolve(record);
      },
    };

    const categoriesRepositoryStub = {
      findAllOrdered: () =>
        Promise.resolve(
          [...categoriesStore.values()].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        ),
    };

    const paymentMethodsRepositoryStub = {
      findAllOrdered: () =>
        Promise.resolve(
          [...paymentMethodsStore.values()].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        ),
    };

    const expensesRepositoryStub = {
      findById: (ownerId: string, id: string) => {
        const existing = expensesStore.get(id);
        if (!existing || existing.userId !== ownerId)
          return Promise.resolve(null);
        return Promise.resolve({
          ...existing,
          category: categoriesStore.get(existing.categoryId)!,
          paymentMethod: paymentMethodsStore.get(existing.paymentMethodId)!,
        });
      },
      findFiltered: (ownerId: string, query: ListExpensesQueryDto) => {
        const owned = [...expensesStore.values()].filter((e) => {
          if (e.userId !== ownerId) return false;
          if (query.categoryId && e.categoryId !== query.categoryId)
            return false;
          return true;
        });

        if (!query.month) {
          const listed = owned
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, query.limit)
            .map((e) => ({
              ...e,
              category: categoriesStore.get(e.categoryId)!,
              paymentMethod: paymentMethodsStore.get(e.paymentMethodId)!,
            }));
          return Promise.resolve(listed);
        }

        const month = query.month;
        const rows = owned
          .map((e) => {
            const impact = expenseMonthImpact(e, month);
            if (!impact) return null;
            return {
              expense: {
                ...e,
                category: categoriesStore.get(e.categoryId)!,
                paymentMethod: paymentMethodsStore.get(e.paymentMethodId)!,
              },
              impact,
            };
          })
          .filter((row): row is NonNullable<typeof row> => row !== null)
          .sort((a, b) =>
            b.impact.occurrenceDate.localeCompare(a.impact.occurrenceDate),
          )
          .slice(0, query.limit);

        return Promise.resolve(rows);
      },
      createAndSave: (ownerId: string, dto: CreateExpenseDto) => {
        if (!categoriesStore.has(dto.categoryId))
          return Promise.reject(pgError('23503'));
        if (!paymentMethodsStore.has(dto.paymentMethodId)) {
          return Promise.reject(pgError('23503'));
        }
        const now = new Date();
        const record: ExpenseRecord = {
          id: randomUUID(),
          userId: ownerId,
          description: dto.description,
          amountCents: dto.amountCents,
          date: dto.date,
          categoryId: dto.categoryId,
          category: categoriesStore.get(dto.categoryId)!,
          paymentMethodId: dto.paymentMethodId,
          paymentMethod: paymentMethodsStore.get(dto.paymentMethodId)!,
          type: dto.type,
          recurrence: dto.recurrence,
          cancelledAt: null,
          createdAt: now,
          updatedAt: now,
        };
        expensesStore.set(record.id, record);
        return Promise.resolve(record);
      },
      updateById: (ownerId: string, id: string, dto: UpdateExpenseDto) => {
        const existing = expensesStore.get(id);
        if (!existing || existing.userId !== ownerId)
          return Promise.resolve(null);
        if (dto.categoryId && !categoriesStore.has(dto.categoryId)) {
          return Promise.reject(pgError('23503'));
        }
        if (
          dto.paymentMethodId &&
          !paymentMethodsStore.has(dto.paymentMethodId)
        ) {
          return Promise.reject(pgError('23503'));
        }
        const categoryId = dto.categoryId ?? existing.categoryId;
        const paymentMethodId = dto.paymentMethodId ?? existing.paymentMethodId;
        const updated: ExpenseRecord = {
          ...existing,
          ...dto,
          categoryId,
          paymentMethodId,
          cancelledAt:
            dto.cancelledAt === undefined
              ? existing.cancelledAt
              : dto.cancelledAt,
          category: categoriesStore.get(categoryId)!,
          paymentMethod: paymentMethodsStore.get(paymentMethodId)!,
          updatedAt: new Date(),
        };
        expensesStore.set(id, updated);
        return Promise.resolve(updated);
      },
      deleteById: (ownerId: string, id: string) => {
        const existing = expensesStore.get(id);
        if (!existing || existing.userId !== ownerId)
          return Promise.resolve(false);
        expensesStore.delete(id);
        return Promise.resolve(true);
      },
    };

    const investmentsServiceStub = {
      getOverview: () =>
        Promise.resolve({
          macro: {
            selic: { latest: { date: '2026-12-01', value: 12.25 }, series: [] },
            ipcaMonth: {
              latest: { date: '2026-11-01', value: 0.3 },
              series: [],
            },
            ipca12m: { latest: { date: '2026-11-01', value: 4.1 }, series: [] },
            usdBrl: { latest: { date: '2026-12-24', value: 5.4 }, series: [] },
          },
          indexes: [],
          crypto: [],
          stocks: [],
          fiis: [],
        }),
      getMacro: () =>
        Promise.resolve({
          selic: { latest: { date: '2026-12-01', value: 12.25 }, series: [] },
          ipcaMonth: { latest: { date: '2026-11-01', value: 0.3 }, series: [] },
          ipca12m: { latest: { date: '2026-11-01', value: 4.1 }, series: [] },
          usdBrl: { latest: { date: '2026-12-24', value: 5.4 }, series: [] },
        }),
      listCrypto: () =>
        Promise.resolve([
          {
            kind: 'crypto',
            symbol: 'BTC',
            name: 'Bitcoin',
            priceBrl: 500_000,
            changePercent: 1.2,
            currency: 'BRL',
            source: 'coingecko',
            asOf: '2026-12-26T12:00:00.000Z',
          },
        ]),
      getCrypto: (id: string) => {
        if (id !== 'bitcoin') {
          return Promise.reject(
            new NotFoundException('Crypto asset not found'),
          );
        }
        return Promise.resolve({
          kind: 'crypto',
          symbol: 'BTC',
          name: 'Bitcoin',
          priceBrl: 500_000,
          changePercent: 1.2,
          currency: 'BRL',
          source: 'coingecko',
          asOf: '2026-12-26T12:00:00.000Z',
        });
      },
      listAssets: () =>
        Promise.resolve([
          {
            kind: 'fii',
            symbol: 'MXRF11',
            name: 'Maxi Renda',
            priceBrl: 10.5,
            changePercent: 0.4,
            currency: 'BRL',
            source: 'brapi',
            asOf: '2026-12-26T12:00:00.000Z',
          },
        ]),
      getCryptoHistory: (id: string) => {
        if (id !== 'bitcoin') {
          return Promise.reject(
            new NotFoundException('Crypto asset not found'),
          );
        }
        return Promise.resolve({
          kind: 'crypto',
          symbol: 'BTC',
          currency: 'BRL',
          source: 'coingecko',
          range: '3mo',
          interval: '1d',
          points: [
            {
              at: '2026-12-25T00:00:00.000Z',
              date: '2026-12-25',
              openBrl: null,
              highBrl: null,
              lowBrl: null,
              closeBrl: 490_000,
              adjustedCloseBrl: 490_000,
              volume: 1,
            },
          ],
        });
      },
      getAssetHistory: (ticker: string) => {
        if (ticker !== 'MXRF11') {
          return Promise.reject(new NotFoundException('Asset not found'));
        }
        return Promise.resolve({
          kind: 'fii',
          symbol: 'MXRF11',
          currency: 'BRL',
          source: 'brapi',
          range: '3mo',
          interval: '1d',
          points: [
            {
              at: '2026-12-25T13:00:00.000Z',
              date: '2026-12-25',
              openBrl: 10.4,
              highBrl: 10.6,
              lowBrl: 10.3,
              closeBrl: 10.5,
              adjustedCloseBrl: 10.5,
              volume: 1000,
            },
          ],
        });
      },
      getAsset: (ticker: string) => {
        if (ticker !== 'MXRF11') {
          return Promise.reject(new NotFoundException('Asset not found'));
        }
        return Promise.resolve({
          kind: 'fii',
          symbol: 'MXRF11',
          name: 'Maxi Renda',
          priceBrl: 10.5,
          changePercent: 0.4,
          currency: 'BRL',
          source: 'brapi',
          asOf: '2026-12-26T12:00:00.000Z',
          fiiFundamentals: {
            referenceDate: '2026-11-01',
            equityBrl: 1_500_000,
            bookValuePerShareBrl: 98.4,
            shareholders: 1200,
            source: 'cvm',
          },
        });
      },
    };

    const dashboardRepositoryStub = {
      getMonthlySnapshot: (ownerId: string, month: string) => {
        const startDate = monthToFirstDay(month);
        const prevMonth = previousMonth(month);

        const salary =
          [...salariesStore.values()]
            .filter(
              (item) => item.userId === ownerId && item.month <= startDate,
            )
            .sort((a, b) => b.month.localeCompare(a.month))[0] ?? null;
        const categories = [...categoriesStore.values()].sort((a, b) =>
          a.name.localeCompare(b.name),
        );

        const owned = [...expensesStore.values()].filter(
          (e) => e.userId === ownerId,
        );
        const currentImpacts = owned
          .map((exp) => ({ exp, impact: expenseMonthImpact(exp, month) }))
          .filter((row) => row.impact !== null);
        const previousTotalSpentCents = owned.reduce((sum, exp) => {
          const impact = expenseMonthImpact(exp, prevMonth);
          return sum + (impact?.monthAmountCents ?? 0);
        }, 0);

        const catMap = new Map<string, number>();
        const typeMap = new Map<ExpenseType, number>();
        for (const { exp, impact } of currentImpacts) {
          catMap.set(
            exp.categoryId,
            (catMap.get(exp.categoryId) ?? 0) + impact!.monthAmountCents,
          );
          typeMap.set(
            exp.type,
            (typeMap.get(exp.type) ?? 0) + impact!.monthAmountCents,
          );
        }

        return Promise.resolve({
          month,
          previousMonth: prevMonth,
          salary: salary
            ? { grossCents: salary.grossCents, netCents: salary.netCents }
            : null,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            color: c.color,
            monthlyLimitCents: null,
          })),
          spentByCategory: [...catMap.entries()].map(
            ([categoryId, totalCents]) => ({
              categoryId,
              totalCents,
            }),
          ),
          spentByType: [...typeMap.entries()].map(([type, totalCents]) => ({
            type,
            totalCents,
          })),
          previousTotalSpentCents,
        });
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validationSchema: envSchema,
          ignoreEnvFile: true,
        }),
        AuthenticationModule.forRoot({
          accessToken: {
            key: process.env.JWT_SECRET,
            ttl: '15m',
            issuer: 'rupaid-api',
            audience: 'rupaid-client',
          },
          refreshToken: false,
        }),
        RateLimitModule,
        HealthModule,
      ],
      controllers: [
        AuthController,
        UsersController,
        NotificationsController,
        CategoriesController,
        PaymentMethodsController,
        SalariesController,
        ExpensesController,
        DashboardController,
        InvestmentsController,
      ],
      providers: [
        AuthService,
        JwtAuth,
        UsersService,
        CategoriesService,
        PaymentMethodsService,
        SalariesService,
        ExpensesService,
        DashboardService,
        { provide: InvestmentsService, useValue: investmentsServiceStub },
        {
          provide: NotificationsService,
          useValue: {
            sendWeeklySummary: (id: string) => {
              const wantsWhatsApp =
                profile.notifyChannel === 'WHATSAPP' ||
                profile.notifyChannel === 'BOTH';
              if (id !== userId || (wantsWhatsApp && !profile.phone)) {
                return Promise.reject(
                  new BadRequestException(
                    'Cadastre um telefone no perfil para receber o resumo no WhatsApp',
                  ),
                );
              }
              return Promise.resolve({
                sent: true,
                channel: profile.notifyChannel,
                frequency: profile.summaryFrequency,
                phone: wantsWhatsApp ? profile.phone : null,
                email:
                  profile.notifyChannel === 'EMAIL' || profile.notifyChannel === 'BOTH'
                    ? profile.email
                    : null,
              });
            },
          },
        },
        { provide: UsersRepository, useValue: usersRepositoryStub },
        { provide: SalariesRepository, useValue: salariesRepositoryStub },
        { provide: CategoriesRepository, useValue: categoriesRepositoryStub },
        {
          provide: PaymentMethodsRepository,
          useValue: paymentMethodsRepositoryStub,
        },
        { provide: ExpensesRepository, useValue: expensesRepositoryStub },
        { provide: DashboardRepository, useValue: dashboardRepositoryStub },
      ],
    })
      .overrideProvider(PasswordHasher)
      .useValue(fastHasher)
      .overrideProvider(DatabaseHealthIndicator)
      .useValue({
        isHealthy: () => ({ database: { status: 'up' } }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'owner@rupaid.local', password: 'secret123' })
      .expect(200);
    token = loginRes.body.accessToken as string;
  });

  beforeEach(() => {
    salariesStore.clear();
    categoriesStore.clear();
    paymentMethodsStore.clear();
    expensesStore.clear();
    profile.cpf = null;
    profile.phone = null;
    profile.birthDate = null;
    profile.notifyChannel = 'WHATSAPP';
    profile.summaryFrequency = 'WEEKLY';
    seedCatalogs();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('Health, Security Headers & Auth', () => {
    it('GET /health and GET /ready are public, skip throttle, and send helmet headers', async () => {
      await request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect('x-content-type-options', 'nosniff')
        .expect({ status: 'ok' });

      await request(app.getHttpServer())
        .get('/ready')
        .expect(200)
        .expect((res) => {
          expect(res.body.status).toBe('ok');
        });
    });

    it('rejects unauthenticated and invalid-token requests on protected routes (401)', async () => {
      await request(app.getHttpServer()).get('/categories').expect(401);
      await request(app.getHttpServer())
        .get('/categories')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('reads and updates the authenticated profile and sends the weekly WhatsApp summary', async () => {
      await request(app.getHttpServer())
        .get('/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.email).toBe('owner@rupaid.local');
          expect(res.body.cpf).toBeNull();
          expect(res.body.phone).toBeNull();
          expect(res.body.notifyChannel).toBe('WHATSAPP');
          expect(res.body.summaryFrequency).toBe('WEEKLY');
        });

      await request(app.getHttpServer())
        .patch('/me')
        .set('Authorization', `Bearer ${token}`)
        .send({ cpf: '111.111.111-11' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/notifications/weekly-summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      await request(app.getHttpServer())
        .patch('/me')
        .set('Authorization', `Bearer ${token}`)
        .send({
          cpf: '529.982.247-25',
          phone: '(11) 98765-4321',
          birthDate: '1995-04-12',
          notifyChannel: 'BOTH',
          summaryFrequency: 'MONTHLY',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.cpf).toBe('52998224725');
          expect(res.body.phone).toBe('5511987654321');
          expect(res.body.birthDate).toBe('1995-04-12');
          expect(res.body.notifyChannel).toBe('BOTH');
          expect(res.body.summaryFrequency).toBe('MONTHLY');
        });

      await request(app.getHttpServer())
        .post('/notifications/weekly-summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect({
          sent: true,
          channel: 'BOTH',
          frequency: 'MONTHLY',
          phone: '5511987654321',
          email: 'owner@rupaid.local',
        });
    });

    it('rejects unknown fields via strictObject (400) and invalid credentials (401)', async () => {
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Teste',
          amountCents: 1000,
          date: '2027-01-10',
          categoryId: foodCategoryId,
          paymentMethodId: pixMethodId,
          type: 'VARIABLE',
          isAdmin: true,
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'owner@rupaid.local', password: 'wrong-password' })
        .expect(401);
    });
  });

  describe('Catalogs', () => {
    it('lists fixed categories and payment methods and rejects writes', async () => {
      await request(app.getHttpServer())
        .get('/categories')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(2);
          expect(res.body[0].name).toBe('Alimentacao');
          expect(res.body[0].monthlyLimitCents).toBeUndefined();
        });

      await request(app.getHttpServer())
        .get('/payment-methods')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(
            res.body.map((item: { code: string }) => item.code).sort(),
          ).toEqual(['CREDIT', 'DEBIT', 'PIX']);
        });

      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Nova', color: '#111111' })
        .expect(404);

      await request(app.getHttpServer())
        .post('/payment-methods')
        .set('Authorization', `Bearer ${token}`)
        .send({ code: 'TED', name: 'TED' })
        .expect(404);
    });
  });

  describe('Salaries', () => {
    it('validates month/body, returns 404 when missing, and upserts salary', async () => {
      await request(app.getHttpServer())
        .get('/salaries/2027-01')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      await request(app.getHttpServer())
        .put('/salaries/2027-01')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 500_000, netCents: 600_000 })
        .expect(400);

      await request(app.getHttpServer())
        .put('/salaries/2027-01')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 1_000_000, netCents: 800_000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.discountsCents).toBe(200_000);
        });

      await request(app.getHttpServer())
        .get('/salaries/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toMatchObject({
            month: '2027-02',
            effectiveFrom: '2027-01',
            netCents: 800_000,
          });
        });

      await request(app.getHttpServer())
        .put('/salaries/2027-03')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 1_200_000, netCents: 900_000 })
        .expect(200);

      await request(app.getHttpServer())
        .get('/salaries/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.netCents).toBe(800_000);
        });

      await request(app.getHttpServer())
        .get('/salaries')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toMatchObject([
            {
              effectiveFrom: '2027-03',
              effectiveUntil: null,
              current: true,
              netCents: 900_000,
            },
            {
              effectiveFrom: '2027-01',
              effectiveUntil: '2027-02',
              current: false,
              netCents: 800_000,
            },
          ]);
        });
    });
  });

  describe('Expenses CRUD, Filters & Pagination Limit', () => {
    it('creates, filters, enforces limit bounds (1..100), edits, and deletes expenses', async () => {
      const exp1 = await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Mercado',
          amountCents: 15_000,
          date: '2027-01-10',
          categoryId: foodCategoryId,
          paymentMethodId: debitMethodId,
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Padaria',
          amountCents: 2500,
          date: '2027-01-12',
          categoryId: foodCategoryId,
          paymentMethodId: pixMethodId,
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .get('/expenses?month=2027-01&limit=1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(1);
          expect(res.body[0].description).toBe('Padaria');
          expect(res.body[0].paymentMethod.code).toBe('PIX');
        });

      await request(app.getHttpServer())
        .get('/expenses?limit=101')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      await request(app.getHttpServer())
        .patch(`/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ amountCents: 18_000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.amountCents).toBe(18_000);
        });

      await request(app.getHttpServer())
        .delete(`/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);
    });

    it('lists monthly and yearly recurrences in the month view and dashboard', async () => {
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Netflix',
          amountCents: 3990,
          date: '2026-01-13',
          categoryId: foodCategoryId,
          paymentMethodId: creditMethodId,
          type: 'FIXED',
          recurrence: 'MONTHLY',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.recurrence).toBe('MONTHLY');
          expect(res.body.cancelledAt).toBeNull();
        });

      const yearly = await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'HBO Max',
          amountCents: 12_000,
          date: '2027-01-13',
          categoryId: foodCategoryId,
          paymentMethodId: creditMethodId,
          type: 'FIXED',
          recurrence: 'YEARLY',
        })
        .expect(201);

      await request(app.getHttpServer())
        .get('/expenses?month=2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(2);
          const netflix = res.body.find(
            (item: { description: string }) => item.description === 'Netflix',
          );
          const hbo = res.body.find(
            (item: { description: string }) => item.description === 'HBO Max',
          );
          expect(netflix).toMatchObject({
            occurrenceDate: '2027-02-13',
            monthAmountCents: 3990,
          });
          expect(hbo).toMatchObject({
            occurrenceDate: '2027-02-13',
            monthAmountCents: 1000,
          });
        });

      await request(app.getHttpServer())
        .get('/dashboard/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.summary.totalSpentCents).toBe(4990);
        });

      await request(app.getHttpServer())
        .patch(`/expenses/${yearly.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancelledAt: '2027-02-20' })
        .expect(200)
        .expect((res) => {
          expect(res.body.cancelledAt).toBe('2027-02-20');
        });

      await request(app.getHttpServer())
        .get('/expenses?month=2027-03')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(
            res.body.map((item: { description: string }) => item.description),
          ).toEqual(['Netflix']);
        });
    });
  });

  describe('Dashboard & Login Rate Limiting', () => {
    it('computes all monthly metrics end-to-end', async () => {
      await request(app.getHttpServer())
        .put('/salaries/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 1_000_000, netCents: 800_000 })
        .expect(200);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Aluguel Jan',
          amountCents: 250_000,
          date: '2027-01-05',
          categoryId: rentCategoryId,
          paymentMethodId: pixMethodId,
          type: 'FIXED',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Aluguel Fev',
          amountCents: 200_000,
          date: '2027-02-05',
          categoryId: rentCategoryId,
          paymentMethodId: pixMethodId,
          type: 'FIXED',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Supermercado Fev',
          amountCents: 120_000,
          date: '2027-02-14',
          categoryId: foodCategoryId,
          paymentMethodId: creditMethodId,
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .get('/dashboard/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.summary).toEqual({
            totalSpentCents: 320_000,
            balanceCents: 480_000,
            committedPercent: 40,
          });
          expect(res.body.comparisonWithPreviousMonth).toEqual({
            previousMonth: '2027-01',
            previousTotalSpentCents: 250_000,
            diffCents: 70_000,
            diffPercent: 28,
          });
        });
    });

    it('serves cached investment market data and rejects invalid queries', async () => {
      await request(app.getHttpServer())
        .get('/investments/overview')
        .expect(401);

      await request(app.getHttpServer())
        .get('/investments/overview')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.macro.selic.latest.value).toBe(12.25);
        });

      await request(app.getHttpServer())
        .get('/investments/crypto?limit=5')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body[0].symbol).toBe('BTC');
          expect(res.body[0].priceBrl).toBe(500_000);
        });

      await request(app.getHttpServer())
        .get('/investments/assets?type=fii')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body[0].symbol).toBe('MXRF11');
        });

      await request(app.getHttpServer())
        .get('/investments/assets/MXRF11')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.fiiFundamentals.source).toBe('cvm');
        });

      await request(app.getHttpServer())
        .get('/investments/assets/MXRF11/history?range=3mo')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.points[0].closeBrl).toBe(10.5);
        });

      await request(app.getHttpServer())
        .get('/investments/crypto/bitcoin/history?range=3mo')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.points[0].closeBrl).toBe(490_000);
        });

      await request(app.getHttpServer())
        .get('/investments/assets/MXRF11/history?range=2y')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      await request(app.getHttpServer())
        .get('/investments/assets?type=crypto')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      await request(app.getHttpServer())
        .get('/investments/crypto/missing-coin')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    it('throttles repeated POST /auth/login attempts with 429 Too Many Requests', async () => {
      let got429 = false;
      for (let i = 0; i < 6; i++) {
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email: 'owner@rupaid.local', password: 'wrong' });
        if (res.status === 429) {
          got429 = true;
          expect(res.headers['retry-after']).toBeDefined();
          break;
        }
      }
      expect(got429).toBe(true);
    });
  });
});
