import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Salary } from '../entities/salary.entity.js';
import { SalariesRepository } from './salaries.repository.js';

describe('SalariesRepository', () => {
  it('finds by firstDay and upserts by month conflict path', async () => {
    const findOneBy = vi.fn().mockResolvedValue(null);
    const upsert = vi.fn().mockResolvedValue(undefined);
    const findOneByOrFail = vi.fn().mockResolvedValue({
      id: 's1',
      month: '2027-01-01',
      grossCents: 1_000_000,
      netCents: 800_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesRepository,
        {
          provide: getRepositoryToken(Salary),
          useValue: { findOneBy, upsert, findOneByOrFail },
        },
      ],
    }).compile();

    const repo = moduleRef.get(SalariesRepository);

    expect(await repo.findByFirstDay('2027-01-01')).toBeNull();
    expect(findOneBy).toHaveBeenCalledWith({ month: '2027-01-01' });

    const saved = await repo.upsertByFirstDay('2027-01-01', {
      grossCents: 1_000_000,
      netCents: 800_000,
    });
    expect(upsert).toHaveBeenCalledWith(
      { month: '2027-01-01', grossCents: 1_000_000, netCents: 800_000 },
      { conflictPaths: ['month'] },
    );
    expect(saved.id).toBe('s1');
  });
});
