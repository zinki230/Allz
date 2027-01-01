import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../../../database/prisma.service';
import type { LoginDto } from '../dto/login.dto';
import type { RegisterDto } from '../dto/register.dto';
import type { ForgotPasswordDto } from '../dto/forgot-password.dto';
import type { ResetPasswordDto } from '../dto/reset-password.dto';
import { NotificationsService } from '../../notifications/notifications.service';

const scrypt = promisify(scryptCallback);
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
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

  async forgotPassword(input: ForgotPasswordDto) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, fullName: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE')
      throw new NotFoundException('Aucun compte n’est associé à cette adresse e-mail.');
    const token = randomBytes(32).toString('hex');
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const frontendUrl = (
      this.config.get<string>('FRONTEND_URL') ??
      this.config.get<string>('APP_URL') ??
      'https://allz-store.com'
    ).replace(/\/$/, '');
    const resetUrl = `${frontendUrl}/reinitialiser-mot-de-passe?token=${token}`;
    const text = [
      `Bonjour ${user.fullName},`,
      '',
      'Vous avez demandé à réinitialiser votre mot de passe Allz.',
      `Ouvrez ce lien pour choisir un nouveau mot de passe : ${resetUrl}`,
      'Ce lien expire dans 1 heure.',
      '',
      'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
    ].join('\n');
    await this.notifications.enqueue({
      userId: user.id,
      channel: 'EMAIL',
      template: 'password-reset',
      payload: {
        to: user.email,
        subject: 'Réinitialisation de votre mot de passe Allz',
        text,
        html: `<p>Bonjour ${user.fullName},</p><p>Vous avez demandé à réinitialiser votre mot de passe Allz.</p><p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p><p>Ce lien expire dans 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.</p>`,
      },
    });
    return { sent: true, message: 'Un lien de réinitialisation a été envoyé à cette adresse e-mail.' };
  }

  async resetPassword(input: ResetPasswordDto) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(input.token.trim()) },
      include: { user: { select: { id: true, status: true } } },
    });
    if (
      !record ||
      record.usedAt ||
      record.expiresAt <= new Date() ||
      record.user.status !== 'ACTIVE'
    ) {
      throw new BadRequestException('Lien de réinitialisation invalide ou expiré.');
    }
    const passwordHash = await this.hashPassword(input.password);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { reset: true };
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
