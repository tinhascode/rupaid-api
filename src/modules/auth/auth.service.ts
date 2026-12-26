import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { AuthTokenResponseDto } from './dto/auth-token-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import { AuthMapper } from './mappers/auth.mapper.js';
import { UsersRepository } from './repositories/users.repository.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: LoginDto): Promise<AuthTokenResponseDto> {
    this.logger.debug('Authenticating user credentials', { email });
    const found = await this.usersRepository.findCredentialsByEmail(email);

    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      this.logger.warn('Authentication failed', { email });
      throw new UnauthorizedException('Invalid email or password');
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      this.logger.log('Rehashing user password with updated parameters', {
        userId: found.id,
      });
      const nextHash = await this.passwordHasher.hash(password);
      await this.usersRepository.updatePasswordHash(found.id, nextHash);
    }

    const issued = await this.tokens.issue(found.id, { method: 'password' });
    this.logger.log('User authenticated', { userId: found.id });
    return AuthMapper.toTokenResponse(issued);
  }
}
