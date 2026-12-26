import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { SalaryHistoryItemDto, SalaryResponseDto } from './dto/salary-response.dto.js';
import { upsertSalaryDtoSchema } from './dto/upsert-salary.dto.js';
import { SalariesRepository } from './repositories/salaries.repository.js';
import { SalariesService } from './salaries.service.js';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('SalariesService', () => {
  it('rejects netCents greater than grossCents and unknown fields in strict schema', () => {
    expect(
      upsertSalaryDtoSchema.safeParse({ grossCents: 500_000, netCents: 600_000 }).success,
    ).toBe(false);
    expect(
      upsertSalaryDtoSchema.safeParse({
        grossCents: 500_000,
        netCents: 400_000,
        extraField: true,
      }).success,
    ).toBe(false);
  });

  it('returns the salary in effect for the month and throws 404 when none exists yet', async () => {
    const findEffectiveByFirstDay = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'sal-1',
        month: '2027-01-01',
        grossCents: 1_000_000,
        netCents: 800_000,
      })
      .mockResolvedValueOnce(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: SalariesRepository,
          useValue: {
            findEffectiveByFirstDay,
            upsertByFirstDay: vi.fn(),
            listByUser: vi.fn(),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    const found = await service.findByMonth(userId, '2027-03');
    expect(findEffectiveByFirstDay).toHaveBeenCalledWith(userId, '2027-03-01');
    expect(found).toBeInstanceOf(SalaryResponseDto);
    expect(found).toMatchObject({
      month: '2027-03',
      effectiveFrom: '2027-01',
      discountsCents: 200_000,
    });

    await expect(service.findByMonth(userId, '2026-12')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lists salary history with the previous version closed by the next change', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: SalariesRepository,
          useValue: {
            findEffectiveByFirstDay: vi.fn(),
            upsertByFirstDay: vi.fn(),
            listByUser: vi.fn().mockResolvedValue([
              {
                id: 'sal-2',
                month: '2027-03-01',
                grossCents: 1_200_000,
                netCents: 900_000,
              },
              {
                id: 'sal-1',
                month: '2027-01-01',
                grossCents: 1_000_000,
                netCents: 800_000,
              },
            ]),
          },
        },
      ],
    }).compile();

    const history = await moduleRef.get(SalariesService).listHistory(userId);
    expect(history[0]).toBeInstanceOf(SalaryHistoryItemDto);
    expect(history).toMatchObject([
      {
        id: 'sal-2',
        effectiveFrom: '2027-03',
        effectiveUntil: null,
        current: true,
      },
      {
        id: 'sal-1',
        effectiveFrom: '2027-01',
        effectiveUntil: '2027-02',
        current: false,
      },
    ]);
  });

  it('upserts salary normalized to day 1 and returns SalaryResponseDto', async () => {
    const upsertByFirstDay = vi.fn().mockResolvedValue({
      id: 'sal-1',
      month: '2027-01-01',
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: SalariesRepository,
          useValue: {
            findEffectiveByFirstDay: vi.fn(),
            upsertByFirstDay,
            listByUser: vi.fn(),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    const result = await service.upsert(userId, '2027-01', {
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    expect(upsertByFirstDay).toHaveBeenCalledWith(userId, '2027-01-01', {
      grossCents: 1_000_000,
      netCents: 780_000,
    });
    expect(result).toBeInstanceOf(SalaryResponseDto);
    expect(result).toEqual({
      id: 'sal-1',
      month: '2027-01',
      effectiveFrom: '2027-01',
      grossCents: 1_000_000,
      netCents: 780_000,
      discountsCents: 220_000,
    });
  });
});
