import { Public } from '@nestjs/authentication';
import { Body, Controller, HttpCode, HttpStatus, Logger, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { AuthTokenResponseDto } from './dto/auth-token-response.dto.js';
import { type LoginDto, loginDtoSchema } from './dto/login.dto.js';

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Autentica o usuario e retorna o access token JWT' })
  @ApiOkResponse({ type: AuthTokenResponseDto })
  login(@Body({ schema: loginDtoSchema }) body: LoginDto): Promise<AuthTokenResponseDto> {
    this.logger.debug('Handling POST /auth/login', { email: body.email });
    return this.authService.login(body);
  }
}
