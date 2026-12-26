import { Controller, Get, Logger } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentMethodResponseDto } from './dto/payment-method-response.dto.js';
import { PaymentMethodsService } from './payment-methods.service.js';

@ApiTags('payment-methods')
@ApiBearerAuth()
@Controller('payment-methods')
export class PaymentMethodsController {
  private readonly logger = new Logger(PaymentMethodsController.name);

  constructor(private readonly paymentMethodsService: PaymentMethodsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista o catalogo fixo de metodos de pagamento' })
  @ApiOkResponse({ type: PaymentMethodResponseDto, isArray: true })
  findAll(): Promise<PaymentMethodResponseDto[]> {
    this.logger.debug('Handling GET /payment-methods');
    return this.paymentMethodsService.findAll();
  }
}
