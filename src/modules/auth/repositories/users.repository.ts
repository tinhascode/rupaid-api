import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { UserProfile } from '../../users/mappers/profile.mapper.js';
import {
  User,
  type NotifyChannel,
  type SummaryFrequency,
} from '../entities/user.entity.js';

export interface UserCredentialsRecord {
  id: string;
  email: string;
  passwordHash: string;
}

export interface UserProfileUpdate {
  cpf?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  notifyChannel?: NotifyChannel;
  summaryFrequency?: SummaryFrequency;
}

const PROFILE_SELECT = {
  id: true,
  email: true,
  cpf: true,
  phone: true,
  birthDate: true,
  notifyChannel: true,
  summaryFrequency: true,
} as const;

const PROFILE_COLUMNS = [
  'user.id',
  'user.email',
  'user.cpf',
  'user.phone',
  'user.birthDate',
  'user.notifyChannel',
  'user.summaryFrequency',
];

@Injectable()
export class UsersRepository {
  private readonly logger = new Logger(UsersRepository.name);

  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  findById(id: string): Promise<Pick<User, 'id' | 'email'> | null> {
    this.logger.debug('Querying user by id', { userId: id });
    return this.users.findOne({
      where: { id },
      select: { id: true, email: true },
    });
  }

  findProfileById(id: string): Promise<UserProfile | null> {
    this.logger.debug('Querying user profile by id', { userId: id });
    return this.users.findOne({
      where: { id },
      select: PROFILE_SELECT,
    });
  }

  listProfiles(): Promise<UserProfile[]> {
    this.logger.debug('Querying user profiles for notifications');
    return this.users
      .createQueryBuilder('user')
      .select(PROFILE_COLUMNS)
      .getMany();
  }

  listProfilesByFrequency(frequency: SummaryFrequency): Promise<UserProfile[]> {
    this.logger.debug('Querying user profiles by summary frequency', { frequency });
    return this.users
      .createQueryBuilder('user')
      .select(PROFILE_COLUMNS)
      .where('user.summaryFrequency = :frequency', { frequency })
      .getMany();
  }

  async updateProfile(
    id: string,
    changes: UserProfileUpdate,
  ): Promise<UserProfile | null> {
    this.logger.debug('Updating user profile', { userId: id });
    const result = await this.users.update({ id }, changes);
    if (!result.affected) return null;
    return this.findProfileById(id);
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentialsRecord | null> {
    this.logger.debug('Querying user credentials by email', { email });
    const found = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();

    if (!found) return null;

    return {
      id: found.id,
      email: found.email,
      passwordHash: found.passwordHash,
    };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    this.logger.debug('Updating user password hash', { userId: id });
    await this.users.update({ id }, { passwordHash });
  }
}
