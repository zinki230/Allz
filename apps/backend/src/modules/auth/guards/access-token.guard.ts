import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(@Inject(JwtService) private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Authentication required');
    try {
      const claims = await this.jwt.verifyAsync<{
        sub: string;
        typ: string;
        email: string;
        roles?: string[];
        permissions?: string[];
      }>(token, {
        secret: process.env.JWT_ACCESS_SECRET!,
      });
      if (claims.typ !== 'access' || !claims.sub) throw new Error('Invalid token type');
      request.user = {
        id: claims.sub,
        email: claims.email,
        roles: claims.roles ?? [],
        permissions: claims.permissions ?? [],
      };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
