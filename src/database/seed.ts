import { PasswordHasher } from '@nestjs/authentication';
import dataSource from './data-source.js';
import { User } from '../modules/auth/entities/user.entity.js';

async function seed() {
  const email = process.env.SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_PASSWORD;

  if (!email || !password) {
    throw new Error('SEED_EMAIL and SEED_PASSWORD environment variables are required');
  }

  await dataSource.initialize();

  try {
    const hasher = new PasswordHasher();
    const passwordHash = await hasher.hash(password);
    const repo = dataSource.getRepository(User);

    const existing = await repo.findOne({ where: { email } });
    if (existing) {
      await repo.update({ id: existing.id }, { passwordHash });
      console.log(`Updated password for existing user: ${email}`);
    } else {
      await repo.insert({ email, passwordHash });
      console.log(`Created user: ${email}`);
    }
  } finally {
    await dataSource.destroy();
  }
}

await seed();
