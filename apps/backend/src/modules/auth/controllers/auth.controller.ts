import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Inject } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { LoginDto } from '../dto/login.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { RegisterDto } from '../dto/register.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { RefreshDto } from '../dto/refresh.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { GoogleLoginDto } from '../dto/google-login.dto';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { AccessTokenGuard } from '../guards/access-token.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('register') register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('forgot-password')
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.auth.forgotPassword(body);
  }

  @Post('reset-password')
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.auth.resetPassword(body);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Get('me')
  me(@Req() request: Request & { user?: { id: string } }) {
    return this.auth.getCurrentUser(request.user!.id);
  }

  @Post('login') async login(
    @Body() body: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const userAgent = request.get('user-agent');
    const ipAddress = request.ip;
    const result = await this.auth.login(body, {
      ...(userAgent ? { userAgent } : {}),
      ...(ipAddress ? { ipAddress } : {}),
    });
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @Post('google')
  async googleLogin(
    @Body() body: GoogleLoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const userAgent = request.get('user-agent');
    const ipAddress = request.ip;
    const result = await this.auth.loginWithGoogle(body.credential, {
      ...(userAgent ? { userAgent } : {}),
      ...(ipAddress ? { ipAddress } : {}),
    });
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @Post('refresh')
  async refresh(
    @Body() body: RefreshDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = body.refreshToken ?? this.readRefreshCookie(request);
    const result = await this.auth.refresh(token);
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Post('logout')
  async logout(
    @Body() body: RefreshDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = body.refreshToken ?? this.readRefreshCookie(request);
    const result = await this.auth.logout(token);
    response.clearCookie('allz_refresh', { path: '/api/v1/auth' });
    return result;
  }

  private readRefreshCookie(request: Request): string {
    const cookie = request.headers.cookie
      ?.split(';')
      .find((part) => part.trim().startsWith('allz_refresh='));
    return cookie ? decodeURIComponent(cookie.trim().slice('allz_refresh='.length)) : '';
  }

  private setRefreshCookie(response: Response, token: string): void {
    const production = process.env.NODE_ENV === 'production';
    response.cookie('allz_refresh', token, {
      httpOnly: true,
      secure: production,
      sameSite: production ? 'none' : 'lax',
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
