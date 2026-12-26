import { PasswordHasher } from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { User } from '../modules/auth/entities/user.entity.js';
import { Category } from '../modules/categories/entities/category.entity.js';
import { PaymentMethod } from '../modules/payment-methods/entities/payment-method.entity.js';
import { CATEGORY_CATALOG, PAYMENT_METHOD_CATALOG } from './catalogs.js';
import dataSource from './data-source.js';

const logger = new Logger('Seed');

async function seedCatalogs() {
  const categories = dataSource.getRepository(Category);
  for (const category of CATEGORY_CATALOG) {
    const existing = await categories.findOne({ where: { name: category.name } });
    if (!existing) {
      await categories.insert({ name: category.name, color: category.color });
    }
  }

  const paymentMethods = dataSource.getRepository(PaymentMethod);
  for (const method of PAYMENT_METHOD_CATALOG) {
    const existing = await paymentMethods.findOne({ where: { code: method.code } });
    if (!existing) {
      await paymentMethods.insert({ code: method.code, name: method.name });
    }
  }

  logger.log('Catalogs ready', {
    categories: CATEGORY_CATALOG.length,
    paymentMethods: PAYMENT_METHOD_CATALOG.length,
  });
}

async function seed() {
  const email = process.env.SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_PASSWORD;

  if (!email || !password) {
    throw new Error('SEED_EMAIL and SEED_PASSWORD environment variables are required');
  }

  logger.log('Starting user seed', { email });
  await dataSource.initialize();

  try {
    await seedCatalogs();

    const hasher = new PasswordHasher();
    const passwordHash = await hasher.hash(password);
    const repo = dataSource.getRepository(User);

    const existing = await repo.findOne({ where: { email } });
    if (existing) {
      await repo.update({ id: existing.id }, { passwordHash });
      logger.log('Updated password for existing user', { userId: existing.id, email });
    } else {
      await repo.insert({ email, passwordHash });
      logger.log('Created user', { email });
    }
  } finally {
    await dataSource.destroy();
  }
}

await seed();
