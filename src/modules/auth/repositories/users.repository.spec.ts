import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { User } from '../entities/user.entity.js';
import { UsersRepository } from './users.repository.js';

describe('UsersRepository', () => {
  it('finds user by id without passwordHash, fetches credentials by email, and updates passwordHash', async () => {
    const findOne = vi
      .fn()
      .mockResolvedValueOnce({ id: 'u1', email: 'me@example.com' })
      .mockResolvedValueOnce({
        id: 'u1',
        email: 'me@example.com',
        cpf: '52998224725',
        phone: '5511987654321',
        birthDate: '1995-04-12',
        notifyChannel: 'WHATSAPP',
        summaryFrequency: 'WEEKLY',
      })
      .mockResolvedValueOnce({
        id: 'u1',
        email: 'me@example.com',
        cpf: '52998224725',
        phone: '5511987654321',
        birthDate: '1995-04-12',
        notifyChannel: 'WHATSAPP',
        summaryFrequency: 'WEEKLY',
      });
    const getOne = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'u1',
        email: 'me@example.com',
        passwordHash: 'hash-1',
      })
      .mockResolvedValueOnce(null);
    const update = vi.fn().mockResolvedValue({ affected: 1 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersRepository,
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne,
            update,
            createQueryBuilder: vi.fn(() => ({
              addSelect: vi.fn().mockReturnThis(),
              where: vi.fn().mockReturnThis(),
              getOne,
            })),
          },
        },
      ],
    }).compile();

    const repo = moduleRef.get(UsersRepository);

    expect(await repo.findById('u1')).toEqual({ id: 'u1', email: 'me@example.com' });
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 'u1' },
      select: { id: true, email: true },
    });

    expect(await repo.findProfileById('u1')).toMatchObject({
      cpf: '52998224725',
      phone: '5511987654321',
    });
    await repo.updateProfile('u1', { phone: '5511987654321' });
    expect(update).toHaveBeenCalledWith({ id: 'u1' }, { phone: '5511987654321' });

    expect(await repo.findCredentialsByEmail('me@example.com')).toEqual({
      id: 'u1',
      email: 'me@example.com',
      passwordHash: 'hash-1',
    });
    expect(await repo.findCredentialsByEmail('missing@example.com')).toBeNull();

    await repo.updatePasswordHash('u1', 'hash-2');
    expect(update).toHaveBeenCalledWith({ id: 'u1' }, { passwordHash: 'hash-2' });
  });
});
