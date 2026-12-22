import { ApiProperty } from '@nestjs/swagger';

export class SalaryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '2027-01' })
  month: string;

  @ApiProperty()
  grossCents: number;

  @ApiProperty()
  netCents: number;

  @ApiProperty()
  discountsCents: number;
}
