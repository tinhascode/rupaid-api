import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { UsersRepository } from '../auth/repositories/users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  async function setup(repository: Partial<UsersRepository>) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repository },
      ],
    }).compile();
    return moduleRef.get(UsersService);
  }

  it('returns the authenticated profile', async () => {
    const service = await setup({
      findProfileById: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'me@example.com',
        cpf: '52998224725',
        phone: '5511987654321',
        birthDate: '1995-04-12',
        notifyChannel: 'WHATSAPP',
        summaryFrequency: 'WEEKLY',
      }),
    });

    await expect(service.getProfile('u1')).resolves.toMatchObject({
      email: 'me@example.com',
      phone: '5511987654321',
      notifyChannel: 'WHATSAPP',
      summaryFrequency: 'WEEKLY',
    });
  });

  it('maps unique CPF or phone to 409 and missing user to 404', async () => {
    const conflict = await setup({
      updateProfile: vi.fn().mockRejectedValue(
        new QueryFailedError('SQL', [], Object.assign(new Error('dup'), { code: '23505' })),
      ),
    });
    await expect(
      conflict.updateProfile('u1', { phone: '5511987654321' }),
    ).rejects.toBeInstanceOf(ConflictException);

    const missing = await setup({
      findProfileById: vi.fn().mockResolvedValue(null),
    });
    await expect(missing.getProfile('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
