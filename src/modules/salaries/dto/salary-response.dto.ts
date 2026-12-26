import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SalaryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({
    example: '2027-03',
    description:
      'Mês consultado em GET /salaries/{month}. No histórico, coincide com effectiveFrom.',
  })
  month: string;

  @ApiProperty({
    example: '2027-01',
    description: 'Mês em que este valor passou a valer',
  })
  effectiveFrom: string;

  @ApiProperty()
  grossCents: number;

  @ApiProperty()
  netCents: number;

  @ApiProperty()
  discountsCents: number;
}

export class SalaryHistoryItemDto extends SalaryResponseDto {
  @ApiPropertyOptional({
    example: '2027-02',
    nullable: true,
    description: 'Último mês em que este valor valeu. Nulo se ainda é o vigente.',
  })
  effectiveUntil: string | null;

  @ApiProperty({
    example: true,
    description:
      'true na versão mais recente, que segue valendo nos meses seguintes até nova atualização.',
  })
  current: boolean;
}
