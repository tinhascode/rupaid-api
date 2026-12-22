import { DataSource } from 'typeorm';
import { User } from '../modules/auth/entities/user.entity.js';
import { Category } from '../modules/categories/entities/category.entity.js';
import { Expense } from '../modules/expenses/entities/expense.entity.js';
import { Salary } from '../modules/salaries/entities/salary.entity.js';
import { InitialSchema1766368800000 } from './migrations/1766368800000-InitialSchema.js';

const useSsl = (process.env.DATABASE_SSL ?? 'true').toLowerCase() !== 'false';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  synchronize: false,
  entities: [User, Salary, Category, Expense],
  migrations: [InitialSchema1766368800000],
});
