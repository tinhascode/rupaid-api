import { AuthenticationRegistry } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuth } from './jwt-auth.provider.js';
import { UsersRepository } from './repositories/users.repository.js';

describe('JwtAuth', () => {
  async function setup(foundUser: { id: string; email: string } | null) {
    const findById = vi.fn().mockResolvedValue(foundUser);
    const registerProvider = vi.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        JwtAuth,
        {
          provide: UsersRepository,
          useValue: { findById },
        },
        {
          provide: AuthenticationRegistry,
          useValue: { registerProvider },
        },
      ],
    }).compile();

    return { provider: moduleRef.get(JwtAuth), findById, registerProvider };
  }

  it('registers itself in AuthenticationRegistry and resolves user by sub', async () => {
    const { provider, findById, registerProvider } = await setup({
      id: 'u1',
      email: 'me@example.com',
    });

    expect(registerProvider).toHaveBeenCalledWith(provider, { order: 0 });
    const user = await provider.validate({ sub: 'u1' });
    expect(findById).toHaveBeenCalledWith('u1');
    expect(user).toEqual({ id: 'u1', email: 'me@example.com' });
  });

  it('returns null when sub is missing or user no longer exists', async () => {
    const { provider, findById } = await setup(null);

    expect(await provider.validate({})).toBeNull();
    expect(findById).not.toHaveBeenCalled();

    expect(await provider.validate({ sub: 'deleted-id' })).toBeNull();
    expect(findById).toHaveBeenCalledOnce();
  });
});
