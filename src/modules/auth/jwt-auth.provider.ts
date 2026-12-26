import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import type { AuthUser } from './auth.types.js';
import { AuthMapper } from './mappers/auth.mapper.js';
import { UsersRepository } from './repositories/users.repository.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  private readonly logger = new Logger(JwtAuth.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  async validate({ sub }: JwtClaims): Promise<AuthUser | null> {
    if (!sub) return null;
    const user = await this.usersRepository.findById(sub);
    if (!user) {
      this.logger.warn('JWT token references unknown user', { userId: sub });
      return null;
    }
    this.logger.debug('JWT token validated', { userId: user.id });
    return AuthMapper.toAuthUser(user);
  }
}
