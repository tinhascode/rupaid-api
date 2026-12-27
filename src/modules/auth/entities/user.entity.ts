import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const NOTIFY_CHANNELS = ['WHATSAPP', 'EMAIL', 'BOTH'] as const;
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];

export const SUMMARY_FREQUENCIES = ['WEEKLY', 'MONTHLY'] as const;
export type SummaryFrequency = (typeof SUMMARY_FREQUENCIES)[number];

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'varchar', length: 11, unique: true, nullable: true })
  cpf: string | null;

  @Column({ type: 'varchar', length: 13, unique: true, nullable: true })
  phone: string | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate: string | null;

  @Column({
    name: 'notify_channel',
    type: 'varchar',
    length: 16,
    default: 'WHATSAPP',
  })
  notifyChannel: NotifyChannel;

  @Column({
    name: 'summary_frequency',
    type: 'varchar',
    length: 16,
    default: 'WEEKLY',
  })
  summaryFrequency: SummaryFrequency;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
