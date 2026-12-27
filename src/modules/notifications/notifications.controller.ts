import { CurrentUser } from '@nestjs/authentication';
import { Controller, HttpCode, HttpStatus, Logger, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import {
  NotificationsService,
  type SummarySendResult,
} from './notifications.service.js';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notifications: NotificationsService) {}

  @Post('weekly-summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Envia agora o resumo de gastos no canal e na frequencia salvos no perfil',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        sent: { type: 'boolean', example: true },
        channel: { type: 'string', example: 'WHATSAPP' },
        frequency: { type: 'string', example: 'WEEKLY' },
        phone: { type: 'string', nullable: true, example: '5511987654321' },
        email: { type: 'string', nullable: true, example: 'voce@exemplo.com' },
      },
    },
  })
  sendWeeklySummary(@CurrentUser() user: AuthUser): Promise<SummarySendResult> {
    this.logger.debug('Handling POST /notifications/weekly-summary', {
      userId: user.id,
    });
    return this.notifications.sendWeeklySummary(user.id);
  }
}
