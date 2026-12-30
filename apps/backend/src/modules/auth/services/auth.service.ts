import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../../../database/prisma.service';
import type { LoginDto } from '../dto/login.dto';
import type { RegisterDto } from '../dto/register.dto';

const scrypt = promisify(scryptCallback);
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await this.hashPassword(input.password);
    try {
      const user = await this.prisma.user.create({
        data: { email, fullName: input.fullName.trim(), passwordHash },
        select: { id: true, email: true, fullName: true, createdAt: true },
      });
      return { user };
    } catch (error) {
      if (this.isUniqueError(error))
        throw new ConflictException('An account with this email already exists');
      throw error;
    }
  }

  async login(input: LoginDto, metadata: { userAgent?: string; ipAddress?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      include: {
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
      },
    });
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !user.passwordHash ||
      !(await this.verifyPassword(input.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Email or password is incorrect');
    }
    const roles = user.roles.map(({ role }) => role.code);
    const permissions = [
      ...new Set(
        user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.code)),
      ),
    ];
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user.id, email: user.email, typ: 'access', roles, permissions },
        {
          secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
        },
      ),
      this.jwt.signAsync(
        { sub: user.id, typ: 'refresh', nonce: randomBytes(16).toString('hex') },
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get('JWT_REFRESH_TTL', '7d'),
        },
      ),
    ]);
    const decoded = this.jwt.decode(refreshToken) as { exp: number };
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(decoded.exp * 1000),
        ...(metadata.userAgent ? { userAgent: metadata.userAgent } : {}),
        ...(metadata.ipAddress ? { ipAddress: metadata.ipAddress } : {}),
      },
    });
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
      user: { id: user.id, email: user.email, fullName: user.fullName, roles },
    };
  }

  async loginWithGoogle(idToken: string, metadata: { userAgent?: string; ipAddress?: string }) {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId) throw new UnauthorizedException('Google sign-in is not configured');

    let payload;
    try {
      const ticket = await this.googleClient.verifyIdToken({ idToken, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Google credential is invalid or expired');
    }
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException('A verified Google email is required');
    }

    const email = payload.email.trim().toLowerCase();
    const existingByGoogle = await this.prisma.user.findUnique({
      where: { googleSubject: payload.sub },
    });
    let user = existingByGoogle;
    if (!user) {
      const existingByEmail = await this.prisma.user.findUnique({ where: { email } });
      if (existingByEmail) {
        if (existingByEmail.status !== 'ACTIVE')
          throw new UnauthorizedException('This account is not active');
        user = await this.prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            googleSubject: payload.sub,
            emailVerifiedAt: existingByEmail.emailVerifiedAt ?? new Date(),
          },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            email,
            googleSubject: payload.sub,
            fullName: payload.name?.trim().slice(0, 160) || email.split('@')[0] || 'Client',
            emailVerifiedAt: new Date(),
          },
        });
      }
    }
    if (user.status !== 'ACTIVE') throw new UnauthorizedException('This account is not active');

    const userWithRoles = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: {
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
      },
    });
    return this.createSession(userWithRoles, metadata);
  }

  async refresh(refreshToken: string) {
    let claims: { sub: string; typ: string };
    try {
      claims = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (claims.typ !== 'refresh') throw new UnauthorizedException('Invalid refresh token');
    const hash = hashToken(refreshToken);
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: hash },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: { include: { permissions: { include: { permission: true } } } },
              },
            },
          },
        },
      },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException('Refresh session is no longer valid');
    }
    // Keep the refresh token stable so multiple tabs or the installed app do not
    // invalidate each other. Only the short-lived access token is renewed.
    const user = session.user;
    const roles = user.roles.map(({ role }) => role.code);
    const permissions = [
      ...new Set(
        user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.code)),
      ),
    ];
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, typ: 'access', roles, permissions },
      {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
      },
    );
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
      user: { id: user.id, email: user.email, fullName: user.fullName, roles },
    };
  }

  async logout(refreshToken: string) {
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        emailVerifiedAt: true,
        roles: { select: { role: { select: { code: true } } } },
      },
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is not active');
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      emailVerified: Boolean(user.emailVerifiedAt),
      roles: user.roles.map(({ role }) => role.code),
    };
  }

  private async createSession(
    user: {
      id: string;
      email: string;
      fullName: string;
      roles: { role: { code: string; permissions: { permission: { code: string } }[] } }[];
    },
    metadata: { userAgent?: string; ipAddress?: string },
  ) {
    const roles = user.roles.map(({ role }) => role.code);
    const permissions = [
      ...new Set(
        user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.code)),
      ),
    ];
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user.id, email: user.email, typ: 'access', roles, permissions },
        {
          secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
        },
      ),
      this.jwt.signAsync(
        { sub: user.id, typ: 'refresh', nonce: randomBytes(16).toString('hex') },
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get('JWT_REFRESH_TTL', '7d'),
        },
      ),
    ]);
    const decoded = this.jwt.decode(refreshToken) as { exp: number };
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(decoded.exp * 1000),
        ...(metadata.userAgent ? { userAgent: metadata.userAgent } : {}),
        ...(metadata.ipAddress ? { ipAddress: metadata.ipAddress } : {}),
      },
    });
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
      user: { id: user.id, email: user.email, fullName: user.fullName, roles },
    };
  }

  private async loginWithUser(user: {
    id: string;
    email: string;
    fullName: string;
    roles: { role: { code: string; permissions: { permission: { code: string } }[] } }[];
  }) {
    const roles = user.roles.map(({ role }) => role.code);
    const permissions = [
      ...new Set(
        user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.code)),
      ),
    ];
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user.id, email: user.email, typ: 'access', roles, permissions },
        {
          secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
        },
      ),
      this.jwt.signAsync(
        { sub: user.id, typ: 'refresh', nonce: randomBytes(16).toString('hex') },
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get('JWT_REFRESH_TTL', '7d'),
        },
      ),
    ]);
    const decoded = this.jwt.decode(refreshToken) as { exp: number };
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(decoded.exp * 1000),
      },
    });
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_ACCESS_TTL', '15m'),
      user: { id: user.id, email: user.email, fullName: user.fullName, roles },
    };
  }

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    return `scrypt$${salt}$${derived.toString('hex')}`;
  }

  private async verifyPassword(password: string, stored: string) {
    const [algorithm, salt, hash] = stored.split('$');
    if (algorithm !== 'scrypt' || !salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = (await scrypt(password, salt, expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private isUniqueError(error: unknown): error is { code: string } {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
  }
}
