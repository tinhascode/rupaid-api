import { ApiProperty } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ example: '#3B82F6' })
  color: string;

  @ApiProperty({ nullable: true, type: Number })
  monthlyLimitCents: number | null;
}
