import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { AuthTokenResponseDto } from './dto/auth-token-response.dto.js';
import { UsersRepository } from './repositories/users.repository.js';

describe('AuthService', () => {
  async function setup(options: {
    foundUser?: { id: string; email: string; passwordHash: string } | null;
    verifyResult?: boolean;
    needsRehash?: boolean;
  }) {
    const findCredentialsByEmail = vi.fn().mockResolvedValue(options.foundUser ?? null);
    const updatePasswordHash = vi.fn().mockResolvedValue(undefined);
    const verify = vi.fn().mockResolvedValue(options.verifyResult ?? false);
    const needsRehash = vi.fn().mockReturnValue(options.needsRehash ?? false);
    const hash = vi.fn().mockResolvedValue('rehashed-password');
    const issue = vi
      .fn()
      .mockResolvedValue({ accessToken: 'jwt-token', expiresIn: 3600 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersRepository,
          useValue: { findCredentialsByEmail, updatePasswordHash },
        },
        {
          provide: PasswordHasher,
          useValue: { verify, needsRehash, hash },
        },
        {
          provide: TokenService,
          useValue: { issue },
        },
      ],
    }).compile();

    return {
      service: moduleRef.get(AuthService),
      verify,
      hash,
      updatePasswordHash,
      issue,
    };
  }

  it('still calls passwordHasher.verify with undefined when email does not exist (timing-safe)', async () => {
    const { service, verify, issue } = await setup({
      foundUser: null,
      verifyResult: false,
    });

    await expect(
      service.login({ email: 'missing@example.com', password: 'secret' }),
    ).rejects.toThrow(UnauthorizedException);

    expect(verify).toHaveBeenCalledWith('secret', undefined);
    expect(issue).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when password does not match', async () => {
    const { service, issue } = await setup({
      foundUser: { id: 'u1', email: 'me@example.com', passwordHash: 'stored-hash' },
      verifyResult: false,
    });

    await expect(
      service.login({ email: 'me@example.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(issue).not.toHaveBeenCalled();
  });

  it('issues AuthTokenResponseDto without rehashing when hash is current', async () => {
    const { service, hash, updatePasswordHash } = await setup({
      foundUser: { id: 'u1', email: 'me@example.com', passwordHash: 'fresh-hash' },
      verifyResult: true,
      needsRehash: false,
    });

    const result = await service.login({ email: 'me@example.com', password: 'secret' });

    expect(hash).not.toHaveBeenCalled();
    expect(updatePasswordHash).not.toHaveBeenCalled();
    expect(result).toBeInstanceOf(AuthTokenResponseDto);
    expect(result).toEqual({ accessToken: 'jwt-token', expiresIn: 3600 });
  });

  it('updates passwordHash when needsRehash is true', async () => {
    const { service, hash, updatePasswordHash, issue } = await setup({
      foundUser: { id: 'u1', email: 'me@example.com', passwordHash: 'old-hash' },
      verifyResult: true,
      needsRehash: true,
    });

    const result = await service.login({ email: 'me@example.com', password: 'secret' });

    expect(hash).toHaveBeenCalledWith('secret');
    expect(updatePasswordHash).toHaveBeenCalledWith('u1', 'rehashed-password');
    expect(issue).toHaveBeenCalledWith('u1', { method: 'password' });
    expect(result).toBeInstanceOf(AuthTokenResponseDto);
  });
});
