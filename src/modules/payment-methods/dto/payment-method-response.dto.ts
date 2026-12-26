import { ApiProperty } from '@nestjs/swagger';

export class PaymentMethodResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'PIX' })
  code: string;

  @ApiProperty({ example: 'Pix' })
  name: string;
}
