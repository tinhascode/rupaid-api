import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from './auth.types.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  async validate({ sub }: JwtClaims): Promise<AuthUser | null> {
    if (!sub) return null;
    const user = await this.users.findOne({
      where: { id: sub },
      select: { id: true, email: true },
    });
    return user ? { id: user.id, email: user.email } : null;
  }
}
