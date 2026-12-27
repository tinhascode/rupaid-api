import { ApiProperty } from '@nestjs/swagger';
import {
  NOTIFY_CHANNELS,
  SUMMARY_FREQUENCIES,
  type NotifyChannel,
  type SummaryFrequency,
} from '../../auth/entities/user.entity.js';

export class ProfileResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'voce@exemplo.com' })
  email: string;

  @ApiProperty({ nullable: true, example: '52998224725' })
  cpf: string | null;

  @ApiProperty({ nullable: true, example: '5511987654321' })
  phone: string | null;

  @ApiProperty({ nullable: true, example: '1995-04-12' })
  birthDate: string | null;

  @ApiProperty({ enum: NOTIFY_CHANNELS, example: 'WHATSAPP' })
  notifyChannel: NotifyChannel;

  @ApiProperty({ enum: SUMMARY_FREQUENCIES, example: 'WEEKLY' })
  summaryFrequency: SummaryFrequency;
}
