import { AuthenticationRegistry } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { User } from './entities/user.entity.js';
import { JwtAuth } from './jwt-auth.provider.js';

describe('JwtAuth', () => {
  async function setup(foundUser: { id: string; email: string } | null) {
    const findOne = vi.fn().mockResolvedValue(foundUser);
    const registerProvider = vi.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        JwtAuth,
        {
          provide: getRepositoryToken(User),
          useValue: { findOne },
        },
        {
          provide: AuthenticationRegistry,
          useValue: { registerProvider },
        },
      ],
    }).compile();

    return { provider: moduleRef.get(JwtAuth), findOne, registerProvider };
  }

  it('registers itself in AuthenticationRegistry and resolves user by sub', async () => {
    const { provider, findOne, registerProvider } = await setup({
      id: 'u1',
      email: 'me@example.com',
    });

    expect(registerProvider).toHaveBeenCalledWith(provider, { order: 0 });
    const user = await provider.validate({ sub: 'u1' });
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 'u1' },
      select: { id: true, email: true },
    });
    expect(user).toEqual({ id: 'u1', email: 'me@example.com' });
  });

  it('returns null when sub is missing or user no longer exists', async () => {
    const { provider, findOne } = await setup(null);

    expect(await provider.validate({})).toBeNull();
    expect(findOne).not.toHaveBeenCalled();

    expect(await provider.validate({ sub: 'deleted-id' })).toBeNull();
    expect(findOne).toHaveBeenCalledOnce();
  });
});
