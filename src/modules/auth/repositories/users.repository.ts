import { Injectable } from '@nestjs/common';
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
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  findById(id: string): Promise<Pick<User, 'id' | 'email'> | null> {
    return this.users.findOne({
      where: { id },
      select: { id: true, email: true },
    });
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentialsRecord | null> {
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
    await this.users.update({ id }, { passwordHash });
  }
}
