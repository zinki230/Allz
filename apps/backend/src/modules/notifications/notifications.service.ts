import { Injectable, Inject, ServiceUnavailableException } from '@nestjs/common';
import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';

type NotificationJob = { notificationId: string };
type EmailPayload = { to?: string; subject?: string; text?: string; html?: string };

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private queue?: Queue<NotificationJob>;
  private worker?: Worker<NotificationJob>;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    if (this.config.get('SKIP_INFRASTRUCTURE_CONNECTIONS') === 'true') return;
    const redis = new URL(this.config.get<string>('REDIS_URL', 'redis://localhost:6379'));
    const connection = {
      host: redis.hostname,
      port: Number(redis.port || 6379),
      ...(redis.password ? { password: decodeURIComponent(redis.password) } : {}),
      maxRetriesPerRequest: null,
      ...(redis.username ? { username: decodeURIComponent(redis.username) } : {}),
      ...(redis.protocol === 'rediss:' ? { tls: {} } : {}),
    };
    this.queue = new Queue<NotificationJob>('notifications', {
      connection,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    });
    this.worker = new Worker<NotificationJob>(
      'notifications',
      (job) => this.deliver(job.data.notificationId),
      { connection, concurrency: 5 },
    );
  }

  async onModuleDestroy() {
    await Promise.all([this.worker?.close(), this.queue?.close()]);
  }

  async enqueue(input: {
    userId?: string;
    channel: 'EMAIL' | 'SMS' | 'PUSH' | 'WHATSAPP';
    template: string;
    payload: Record<string, unknown>;
  }) {
    if (!this.queue) throw new ServiceUnavailableException('Redis notification worker is disabled');
    const notification = await this.prisma.notification.create({
      data: {
        ...(input.userId ? { userId: input.userId } : {}),
        channel: input.channel,
        template: input.template,
        payload: input.payload as Prisma.InputJsonObject,
      },
    });
    try {
      await this.queue.add(
        'deliver',
        { notificationId: notification.id },
        { jobId: notification.id },
      );
    } catch (error) {
      await this.prisma.notification.update({
        where: { id: notification.id },
        data: { status: 'FAILED', failureCode: 'QUEUE_UNAVAILABLE' },
      });
      throw error;
    }
    return {
      id: notification.id,
      channel: notification.channel,
      status: notification.status,
      createdAt: notification.createdAt,
    };
  }

  private async deliver(notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
      include: { user: { select: { email: true } } },
    });
    if (!notification || notification.status === 'SENT') return;
    try {
      if (notification.channel !== 'EMAIL')
        throw new Error(`${notification.channel}_PROVIDER_NOT_CONFIGURED`);
      const apiKey = this.config.get<string>('RESEND_API_KEY');
      const from = this.config.get<string>('EMAIL_FROM');
      const payload = notification.payload as EmailPayload;
      const to = payload.to ?? notification.user?.email;
      if (!apiKey || !from) throw new Error('EMAIL_PROVIDER_NOT_CONFIGURED');
      if (!to || !payload.subject || (!payload.text && !payload.html))
        throw new Error('INVALID_EMAIL_PAYLOAD');
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from,
          to,
          subject: payload.subject,
          ...(payload.text ? { text: payload.text } : {}),
          ...(payload.html ? { html: payload.html } : {}),
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`EMAIL_PROVIDER_HTTP_${response.status}`);
      const result = (await response.json()) as { id?: string };
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          ...(result.id ? { providerRef: result.id } : {}),
        },
      });
    } catch (error) {
      const failureCode = error instanceof Error ? error.message.slice(0, 100) : 'DELIVERY_FAILED';
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: { status: 'FAILED', failureCode },
      });
      throw error;
    }
  }
}
