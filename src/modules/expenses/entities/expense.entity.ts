import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { PaymentMethod } from '../../payment-methods/entities/payment-method.entity.js';

export const EXPENSE_TYPES = ['FIXED', 'VARIABLE'] as const;
export type ExpenseType = (typeof EXPENSE_TYPES)[number];

export const EXPENSE_RECURRENCES = ['NONE', 'MONTHLY', 'YEARLY'] as const;
export type ExpenseRecurrence = (typeof EXPENSE_RECURRENCES)[number];

@Entity('expenses')
@Index('idx_expenses_date_category', ['date', 'categoryId'])
@Index('idx_expenses_user_date', ['userId', 'date'])
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ name: 'amount_cents', type: 'integer' })
  amountCents: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.expenses, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ name: 'payment_method_id', type: 'uuid' })
  paymentMethodId: string;

  @ManyToOne(() => PaymentMethod, (paymentMethod) => paymentMethod.expenses, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'payment_method_id' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'varchar', length: 16 })
  type: ExpenseType;

  @Column({ type: 'varchar', length: 16, default: 'NONE' })
  recurrence: ExpenseRecurrence;

  @Column({ name: 'cancelled_at', type: 'date', nullable: true })
  cancelledAt: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
