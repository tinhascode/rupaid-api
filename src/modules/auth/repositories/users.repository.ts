import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';

export interface UserCredentialsRecord {
  id: string;
  email: string;
  passwordHash: string;
}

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
