import { randomUUID } from 'node:crypto';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource, QueryFailedError } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.configure.js';
import { envSchema } from '../src/config/env.schema.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { User } from '../src/modules/auth/entities/user.entity.js';
import { JwtAuth } from '../src/modules/auth/jwt-auth.provider.js';
import { CategoriesController } from '../src/modules/categories/categories.controller.js';
import { CategoriesService } from '../src/modules/categories/categories.service.js';
import { Category } from '../src/modules/categories/entities/category.entity.js';
import { DashboardController } from '../src/modules/dashboard/dashboard.controller.js';
import { DashboardService } from '../src/modules/dashboard/dashboard.service.js';
import {
  Expense,
  type ExpenseType,
  type PaymentMethod,
} from '../src/modules/expenses/entities/expense.entity.js';
import { ExpensesController } from '../src/modules/expenses/expenses.controller.js';
import { ExpensesService } from '../src/modules/expenses/expenses.service.js';
import { DatabaseHealthIndicator } from '../src/modules/health/database.health.js';
import { HealthModule } from '../src/modules/health/health.module.js';
import { Salary } from '../src/modules/salaries/entities/salary.entity.js';
import { SalariesController } from '../src/modules/salaries/salaries.controller.js';
import { SalariesService } from '../src/modules/salaries/salaries.service.js';

function pgError(code: string) {
  return new QueryFailedError('SQL', [], Object.assign(new Error(`pg ${code}`), { code }));
}

interface SalaryRecord {
  id: string;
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
  monthlyLimitCents: number | null;
  expenses: ExpenseRecord[];
  createdAt: Date;
  updatedAt: Date;
}

interface ExpenseRecord {
  id: string;
  description: string;
  amountCents: number;
  date: string;
  categoryId: string;
  category: CategoryRecord;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  createdAt: Date;
  updatedAt: Date;
}

describe('Rupaid API (E2E)', () => {
  let app: INestApplication;
  let token: string;

  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const salariesStore = new Map<string, SalaryRecord>();
  const categoriesStore = new Map<string, CategoryRecord>();
  const expensesStore = new Map<string, ExpenseRecord>();

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/rupaid_test';
    process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters-long';
    process.env.JWT_TTL = '15m';
    process.env.CORS_ORIGINS = '';

    const fastHasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await fastHasher.hash('secret123');

    const userRepo = {
      findOne: vi.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(
          where.id === userId ? { id: userId, email: 'owner@rupaid.local' } : null,
        ),
      ),
      createQueryBuilder: vi.fn(() => ({
        addSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockImplementation((_sql: string, params: { email: string }) => ({
          getOne: vi.fn().mockResolvedValue(
            params.email === 'owner@rupaid.local'
              ? { id: userId, email: 'owner@rupaid.local', passwordHash }
              : null,
          ),
        })),
      })),
      update: vi.fn(),
    };

    const salaryRepo = {
      findOneBy: vi.fn(({ month }: { month: string }) =>
        Promise.resolve(salariesStore.get(month) ?? null),
      ),
      findOneByOrFail: vi.fn(({ month }: { month: string }) => {
        const found = salariesStore.get(month);
        if (!found) return Promise.reject(new Error('Not found'));
        return Promise.resolve(found);
      }),
      upsert: vi.fn(
        (data: { month: string; grossCents: number; netCents: number }) => {
          const existing = salariesStore.get(data.month);
          const now = new Date();
          salariesStore.set(data.month, {
            id: existing?.id ?? randomUUID(),
            month: data.month,
            grossCents: data.grossCents,
            netCents: data.netCents,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
          });
          return Promise.resolve();
        },
      ),
    };

    const categoryRepo = {
      find: vi.fn(() => {
        const list = [...categoriesStore.values()].sort((a, b) =>
          a.name.localeCompare(b.name),
        );
        return Promise.resolve(list);
      }),
      create: vi.fn((data: Partial<Category>) => data),
      save: vi.fn((data: Partial<CategoryRecord>) => {
        for (const existing of categoriesStore.values()) {
          if (existing.name === data.name) {
            return Promise.reject(pgError('23505'));
          }
        }
        const now = new Date();
        const category: CategoryRecord = {
          id: randomUUID(),
          name: data.name!,
          color: data.color!,
          monthlyLimitCents: data.monthlyLimitCents ?? null,
          expenses: [],
          createdAt: now,
          updatedAt: now,
        };
        categoriesStore.set(category.id, category);
        return Promise.resolve(category);
      }),
      update: vi.fn(
        ({ id }: { id: string }, changes: Partial<CategoryRecord>) => {
          const existing = categoriesStore.get(id);
          if (!existing) return Promise.resolve({ affected: 0 });
          if (changes.name) {
            for (const other of categoriesStore.values()) {
              if (other.id !== id && other.name === changes.name) {
                return Promise.reject(pgError('23505'));
              }
            }
          }
          categoriesStore.set(id, {
            ...existing,
            ...changes,
            updatedAt: new Date(),
          });
          return Promise.resolve({ affected: 1 });
        },
      ),
      findOneBy: vi.fn(({ id }: { id: string }) =>
        Promise.resolve(categoriesStore.get(id) ?? null),
      ),
      delete: vi.fn(({ id }: { id: string }) => {
        if (!categoriesStore.has(id)) return Promise.resolve({ affected: 0 });
        for (const expense of expensesStore.values()) {
          if (expense.categoryId === id) {
            return Promise.reject(pgError('23503'));
          }
        }
        categoriesStore.delete(id);
        return Promise.resolve({ affected: 1 });
      }),
    };

    const expenseRepo = {
      create: vi.fn((data: Partial<ExpenseRecord>) => data),
      save: vi.fn((data: Partial<ExpenseRecord>) => {
        if (!categoriesStore.has(data.categoryId!)) {
          return Promise.reject(pgError('23503'));
        }
        const now = new Date();
        const expense: ExpenseRecord = {
          id: randomUUID(),
          description: data.description!,
          amountCents: data.amountCents!,
          date: data.date!,
          categoryId: data.categoryId!,
          category: categoriesStore.get(data.categoryId!)!,
          paymentMethod: data.paymentMethod as PaymentMethod,
          type: data.type as ExpenseType,
          createdAt: now,
          updatedAt: now,
        };
        expensesStore.set(expense.id, expense);
        return Promise.resolve(expense);
      }),
      findOne: vi.fn(({ where }: { where: { id: string } }) => {
        const exp = expensesStore.get(where.id);
        if (!exp) return Promise.resolve(null);
        return Promise.resolve({
          ...exp,
          category: categoriesStore.get(exp.categoryId)!,
        });
      }),
      update: vi.fn(({ id }: { id: string }, changes: Partial<ExpenseRecord>) => {
        const existing = expensesStore.get(id);
        if (!existing) return Promise.resolve({ affected: 0 });
        if (changes.categoryId && !categoriesStore.has(changes.categoryId)) {
          return Promise.reject(pgError('23503'));
        }
        const updated: ExpenseRecord = {
          ...existing,
          ...changes,
          category: categoriesStore.get(changes.categoryId ?? existing.categoryId)!,
          updatedAt: new Date(),
        };
        expensesStore.set(id, updated);
        return Promise.resolve({ affected: 1 });
      }),
      delete: vi.fn(({ id }: { id: string }) => {
        if (!expensesStore.has(id)) return Promise.resolve({ affected: 0 });
        expensesStore.delete(id);
        return Promise.resolve({ affected: 1 });
      }),
      createQueryBuilder: vi.fn(() => {
        let startDate: string | undefined;
        let endDate: string | undefined;
        let categoryId: string | undefined;
        let groupByCol: string | undefined;

        const filterExpenses = () =>
          [...expensesStore.values()]
            .filter((e) => {
              if (startDate && e.date < startDate) return false;
              if (endDate && e.date >= endDate) return false;
              if (categoryId && e.categoryId !== categoryId) return false;
              return true;
            })
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((e) => ({ ...e, category: categoriesStore.get(e.categoryId)! }));

        const qb = {
          leftJoinAndSelect: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnThis(),
          addOrderBy: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          addSelect: vi.fn().mockReturnThis(),
          where: vi.fn((_sql: string, params?: Record<string, string>) => {
            if (params?.startDate) startDate = params.startDate;
            if (params?.endDate) endDate = params.endDate;
            if (params?.prevStartDate) {
              startDate = params.prevStartDate;
              endDate = params.startDate;
            }
            return qb;
          }),
          andWhere: vi.fn((_sql: string, params?: Record<string, string>) => {
            if (params?.startDate) startDate = params.startDate;
            if (params?.endDate) endDate = params.endDate;
            if (params?.categoryId) categoryId = params.categoryId;
            return qb;
          }),
          groupBy: vi.fn((col: string) => {
            groupByCol = col;
            return qb;
          }),
          getMany: vi.fn(() => Promise.resolve(filterExpenses())),
          getRawMany: vi.fn(() => {
            const items = filterExpenses();
            if (groupByCol === 'expense.category_id') {
              const sums = new Map<string, number>();
              for (const item of items) {
                sums.set(item.categoryId, (sums.get(item.categoryId) ?? 0) + item.amountCents);
              }
              return Promise.resolve(
                [...sums.entries()].map(([catId, total]) => ({
                  categoryId: catId,
                  totalCents: String(total),
                })),
              );
            }
            if (groupByCol === 'expense.type') {
              const sums = new Map<ExpenseType, number>();
              for (const item of items) {
                sums.set(item.type, (sums.get(item.type) ?? 0) + item.amountCents);
              }
              return Promise.resolve(
                [...sums.entries()].map(([type, total]) => ({
                  type,
                  totalCents: String(total),
                })),
              );
            }
            return Promise.resolve([]);
          }),
          getRawOne: vi.fn(() => {
            const total = filterExpenses().reduce((acc, item) => acc + item.amountCents, 0);
            return Promise.resolve({ totalCents: String(total) });
          }),
        };

        return qb;
      }),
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
          },
          refreshToken: false,
        }),
        HealthModule,
      ],
      controllers: [
        AuthController,
        CategoriesController,
        SalariesController,
        ExpensesController,
        DashboardController,
      ],
      providers: [
        AuthService,
        JwtAuth,
        CategoriesService,
        SalariesService,
        ExpensesService,
        DashboardService,
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Salary), useValue: salaryRepo },
        { provide: getRepositoryToken(Category), useValue: categoryRepo },
        { provide: getRepositoryToken(Expense), useValue: expenseRepo },
        {
          provide: DataSource,
          useValue: { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) },
        },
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
    expensesStore.clear();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('Health & Auth', () => {
    it('GET /health and GET /ready are public and return 200', async () => {
      await request(app.getHttpServer())
        .get('/health')
        .expect(200)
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

    it('validates login body (400) and rejects wrong credentials (401)', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'not-an-email', password: '' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'owner@rupaid.local', password: 'wrong-password' })
        .expect(401);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'unknown@rupaid.local', password: 'secret123' })
        .expect(401);
    });
  });

  describe('Categories CRUD', () => {
    it('creates, lists, updates, rejects duplicates (409), and deletes a category', async () => {
      // Invalid hex color -> 400
      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Moradia', color: 'blue' })
        .expect(400);

      // Create -> 201
      const created = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Moradia', color: '#3B82F6', monthlyLimitCents: 250_000 })
        .expect(201);

      const categoryId = created.body.id as string;
      expect(created.body).toMatchObject({
        name: 'Moradia',
        color: '#3B82F6',
        monthlyLimitCents: 250_000,
      });

      // Duplicate name -> 409
      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Moradia', color: '#111111' })
        .expect(409);

      // List -> 200
      await request(app.getHttpServer())
        .get('/categories')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(1);
        });

      // Empty PATCH -> 400
      await request(app.getHttpServer())
        .patch(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(400);

      // Update -> 200
      await request(app.getHttpServer())
        .patch(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Casa', monthlyLimitCents: null })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Casa');
          expect(res.body.monthlyLimitCents).toBeNull();
        });

      // Delete -> 204
      await request(app.getHttpServer())
        .delete(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      // Delete again -> 404
      await request(app.getHttpServer())
        .delete(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    it('blocks deleting a category that still has expenses (409)', async () => {
      const cat = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Alimentacao', color: '#EF4444' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Almoco',
          amountCents: 4500,
          date: '2027-01-10',
          categoryId: cat.body.id,
          paymentMethod: 'PIX',
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/categories/${cat.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(409);
    });
  });

  describe('Salaries', () => {
    it('validates month/body, returns 404 when missing, and upserts salary', async () => {
      await request(app.getHttpServer())
        .get('/salaries/2027-13')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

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
          expect(res.body).toMatchObject({
            month: '2027-01',
            grossCents: 1_000_000,
            netCents: 800_000,
            discountsCents: 200_000,
          });
        });

      await request(app.getHttpServer())
        .put('/salaries/2027-01')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 1_100_000, netCents: 850_000 })
        .expect(200);

      await request(app.getHttpServer())
        .get('/salaries/2027-01')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.discountsCents).toBe(250_000);
        });
    });
  });

  describe('Expenses CRUD & Filters', () => {
    it('creates, filters by month and categoryId, edits, and deletes expenses', async () => {
      const food = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Alimentacao', color: '#EF4444' })
        .expect(201);

      const transport = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Transporte', color: '#3B82F6' })
        .expect(201);

      // Invalid calendar date -> 400
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Data invalida',
          amountCents: 1000,
          date: '2027-02-30',
          categoryId: food.body.id,
          paymentMethod: 'PIX',
          type: 'VARIABLE',
        })
        .expect(400);

      // Unknown categoryId -> 404
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Sem categoria',
          amountCents: 1000,
          date: '2027-01-10',
          categoryId: '11111111-1111-4111-8111-111111111111',
          paymentMethod: 'PIX',
          type: 'VARIABLE',
        })
        .expect(404);

      const exp1 = await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Mercado',
          amountCents: 15_000,
          date: '2027-01-10',
          categoryId: food.body.id,
          paymentMethod: 'DEBIT',
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Uber',
          amountCents: 3500,
          date: '2027-02-02',
          categoryId: transport.body.id,
          paymentMethod: 'CREDIT',
          type: 'VARIABLE',
        })
        .expect(201);

      // Filter by month
      await request(app.getHttpServer())
        .get('/expenses?month=2027-01')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(1);
          expect(res.body[0].description).toBe('Mercado');
          expect(res.body[0].category.name).toBe('Alimentacao');
        });

      // Filter by categoryId
      await request(app.getHttpServer())
        .get(`/expenses?categoryId=${transport.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(1);
          expect(res.body[0].description).toBe('Uber');
        });

      // PATCH expense
      await request(app.getHttpServer())
        .patch(`/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ amountCents: 18_000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.amountCents).toBe(18_000);
        });

      // DELETE expense -> 204, then 404
      await request(app.getHttpServer())
        .delete(`/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      await request(app.getHttpServer())
        .delete(`/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });
  });

  describe('Dashboard end-to-end flow', () => {
    it('computes all monthly metrics across salary, categories, fixed/variable and previous month', async () => {
      const food = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Alimentacao', color: '#EF4444', monthlyLimitCents: 100_000 })
        .expect(201);

      const rent = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Moradia', color: '#3B82F6', monthlyLimitCents: 250_000 })
        .expect(201);

      await request(app.getHttpServer())
        .put('/salaries/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .send({ grossCents: 1_000_000, netCents: 800_000 })
        .expect(200);

      // Previous month (2027-01): 250_000
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Aluguel Jan',
          amountCents: 250_000,
          date: '2027-01-05',
          categoryId: rent.body.id,
          paymentMethod: 'PIX',
          type: 'FIXED',
        })
        .expect(201);

      // Current month (2027-02): 200_000 FIXED + 120_000 VARIABLE = 320_000
      await request(app.getHttpServer())
        .post('/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Aluguel Fev',
          amountCents: 200_000,
          date: '2027-02-05',
          categoryId: rent.body.id,
          paymentMethod: 'PIX',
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
          categoryId: food.body.id,
          paymentMethod: 'CREDIT',
          type: 'VARIABLE',
        })
        .expect(201);

      await request(app.getHttpServer())
        .get('/dashboard/2027-02')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            month: '2027-02',
            salary: {
              grossCents: 1_000_000,
              netCents: 800_000,
              discountsCents: 200_000,
            },
            summary: {
              totalSpentCents: 320_000,
              balanceCents: 480_000,
              committedPercent: 40,
            },
            byCategory: [
              {
                categoryId: food.body.id,
                name: 'Alimentacao',
                color: '#EF4444',
                totalSpentCents: 120_000,
                monthlyLimitCents: 100_000,
                limitUsagePercent: 120,
                exceededCents: 20_000,
              },
              {
                categoryId: rent.body.id,
                name: 'Moradia',
                color: '#3B82F6',
                totalSpentCents: 200_000,
                monthlyLimitCents: 250_000,
                limitUsagePercent: 80,
                exceededCents: 0,
              },
            ],
            byType: {
              fixedCents: 200_000,
              variableCents: 120_000,
              fixedPercent: 62.5,
              variablePercent: 37.5,
            },
            comparisonWithPreviousMonth: {
              previousMonth: '2027-01',
              previousTotalSpentCents: 250_000,
              diffCents: 70_000,
              diffPercent: 28,
            },
          });
        });
    });
  });
});
