import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Inject } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { LoginDto } from '../dto/login.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { RegisterDto } from '../dto/register.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { RefreshDto } from '../dto/refresh.dto';
import { AccessTokenGuard } from '../guards/access-token.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('register') register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('login') login(@Body() body: LoginDto, @Req() request: Request) {
    const userAgent = request.get('user-agent');
    const ipAddress = request.ip;
    return this.auth.login(body, {
      ...(userAgent ? { userAgent } : {}),
      ...(ipAddress ? { ipAddress } : {}),
    });
  }

  @Post('refresh') refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Post('logout')
  logout(@Body() body: RefreshDto) {
    return this.auth.logout(body.refreshToken);
  }
}
