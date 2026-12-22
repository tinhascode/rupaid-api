import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthTokenResponseDto } from './dto/auth-token-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import { AuthMapper } from './mappers/auth.mapper.js';
import { UsersRepository } from './repositories/users.repository.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: LoginDto): Promise<AuthTokenResponseDto> {
    const found = await this.usersRepository.findCredentialsByEmail(email);

    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      const nextHash = await this.passwordHasher.hash(password);
      await this.usersRepository.updatePasswordHash(found.id, nextHash);
    }

    const issued = await this.tokens.issue(found.id, { method: 'password' });
    return AuthMapper.toTokenResponse(issued);
  }
}
