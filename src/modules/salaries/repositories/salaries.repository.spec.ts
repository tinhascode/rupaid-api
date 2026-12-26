import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Salary } from '../entities/salary.entity.js';
import { SalariesRepository } from './salaries.repository.js';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('SalariesRepository', () => {
  it('finds by user and firstDay and upserts by userId+month conflict path', async () => {
    const findOneBy = vi.fn().mockResolvedValue(null);
    const findOne = vi.fn().mockResolvedValue(null);
    const find = vi.fn().mockResolvedValue([]);
    const upsert = vi.fn().mockResolvedValue(undefined);
    const findOneByOrFail = vi.fn().mockResolvedValue({
      id: 's1',
      userId,
      month: '2027-01-01',
      grossCents: 1_000_000,
      netCents: 800_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesRepository,
        {
          provide: getRepositoryToken(Salary),
          useValue: { findOneBy, findOne, find, upsert, findOneByOrFail },
        },
      ],
    }).compile();

    const repo = moduleRef.get(SalariesRepository);

    expect(await repo.findByFirstDay(userId, '2027-01-01')).toBeNull();
    expect(findOneBy).toHaveBeenCalledWith({ userId, month: '2027-01-01' });
    expect(await repo.findEffectiveByFirstDay(userId, '2027-03-01')).toBeNull();
    expect(findOne).toHaveBeenCalledWith({
      where: { userId, month: expect.anything() },
      order: { month: 'DESC' },
    });
    expect(await repo.listByUser(userId)).toEqual([]);

    const saved = await repo.upsertByFirstDay(userId, '2027-01-01', {
      grossCents: 1_000_000,
      netCents: 800_000,
    });
    expect(upsert).toHaveBeenCalledWith(
      { userId, month: '2027-01-01', grossCents: 1_000_000, netCents: 800_000 },
      { conflictPaths: ['userId', 'month'] },
    );
    expect(saved.id).toBe('s1');
  });
});
