import { DataSource } from 'typeorm';
import { User } from '../modules/auth/entities/user.entity.js';
import { Category } from '../modules/categories/entities/category.entity.js';
import { Expense } from '../modules/expenses/entities/expense.entity.js';
import { PaymentMethod } from '../modules/payment-methods/entities/payment-method.entity.js';
import { Salary } from '../modules/salaries/entities/salary.entity.js';
import { InitialSchema1766368800000 } from './migrations/1766368800000-InitialSchema.js';
import { EnableRlsLockdown1766680000000 } from './migrations/1766680000000-EnableRlsLockdown.js';
import { UserScopedFinanceAndCatalogs1766710800000 } from './migrations/1766710800000-UserScopedFinanceAndCatalogs.js';
import { ExpenseRecurrence1798300800000 } from './migrations/1798300800000-ExpenseRecurrence.js';
import { UserProfileWhatsapp1798390800000 } from './migrations/1798390800000-UserProfileWhatsapp.js';
import { UserNotifyPreferences1798477200000 } from './migrations/1798477200000-UserNotifyPreferences.js';

const useSsl = (process.env.DATABASE_SSL ?? 'true').toLowerCase() !== 'false';
const timezone = process.env.TZ ?? 'America/Sao_Paulo';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  extra: {
    options: `-c timezone=${timezone}`,
  },
  synchronize: false,
  entities: [User, Salary, Category, PaymentMethod, Expense],
  migrations: [
    InitialSchema1766368800000,
    EnableRlsLockdown1766680000000,
    UserScopedFinanceAndCatalogs1766710800000,
    ExpenseRecurrence1798300800000,
    UserProfileWhatsapp1798390800000,
    UserNotifyPreferences1798477200000,
  ],
});
