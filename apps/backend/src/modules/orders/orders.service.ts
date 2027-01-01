import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { CreateMobileOrderDto, CreateWebOrderDto } from './dto/create-order.dto';
import type { CreateWebCheckoutDto } from './dto/create-web-checkout.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  async cancelMyOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
      select: {
        id: true,
        status: true,
        orderNumber: true,
        total: true,
        currency: true,
        customerId: true,
      },
    });
    if (!order) throw new NotFoundException('Commande introuvable');
    return this.applyOrderCancellation(order);
  }

  async cancelOrderById(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        orderNumber: true,
        total: true,
        currency: true,
        customerId: true,
      },
    });
    if (!order) throw new NotFoundException('Commande introuvable');
    return this.applyOrderCancellation(order);
  }

  private async applyOrderCancellation(order: {
    id: string;
    status: string;
    orderNumber: string;
    total: unknown;
    currency: string;
    customerId: string | null;
  }) {
    if (order.status === 'CANCELED') return { id: order.id, status: 'CANCELED' };
    if (!['AWAITING_REVIEW', 'AWAITING_PAYMENT'].includes(order.status))
      throw new BadRequestException('Cette commande ne peut plus être annulée');
    const reservations = await this.prisma.inventoryReservation.findMany({
      where: { orderId: order.id, status: 'ACTIVE' },
      select: { id: true, stockId: true, quantity: true },
    });
    await this.prisma.$transaction(async (tx) => {
      for (const reservation of reservations) {
        await tx.inventoryStock.update({
          where: { id: reservation.stockId },
          data: { quantityReserved: { decrement: reservation.quantity } },
        });
        await tx.inventoryReservation.update({
          where: { id: reservation.id },
          data: { status: 'RELEASED', releasedAt: new Date() },
        });
      }
      await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELED' } });
    });
    if (order.customerId) {
      void this.notifications
        .enqueue({
          userId: order.customerId,
          channel: 'EMAIL',
          template: 'order-canceled',
          payload: {
            subject: `Commande ${order.orderNumber} annulée`,
            text: `Votre commande ${order.orderNumber} a été annulée. Montant : ${order.total} ${order.currency}.`,
          },
        })
        .catch(() => this.logger.warn(`Cancel notification could not be queued for ${order.id}`));
    }
    return { id: order.id, status: 'CANCELED' };
  }

  async clearMyOrders(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { customerId: userId },
      select: { id: true },
    });
    const ids = orders.map((o) => o.id);
    if (!ids.length) return { deleted: 0 };
    await this.prisma.$transaction(async (tx) => {
      const reservations = await tx.inventoryReservation.findMany({
        where: { orderId: { in: ids }, status: 'ACTIVE' },
        select: { id: true, stockId: true, quantity: true },
      });
      for (const r of reservations) {
        await tx.inventoryStock.update({
          where: { id: r.stockId },
          data: { quantityReserved: { decrement: r.quantity } },
        });
        await tx.inventoryReservation.update({
          where: { id: r.id },
          data: { status: 'RELEASED', releasedAt: new Date() },
        });
      }
      await tx.orderItem.deleteMany({ where: { orderId: { in: ids } } });
      await tx.order.deleteMany({ where: { id: { in: ids } } });
    });
    return { deleted: ids.length };
  }

  async clearAllOrders() {
    const orders = await this.prisma.order.findMany({
      select: { id: true },
    });
    const ids = orders.map((o) => o.id);
    if (!ids.length) return { deleted: 0 };
    await this.prisma.$transaction(async (tx) => {
      const reservations = await tx.inventoryReservation.findMany({
        where: { orderId: { in: ids } },
        select: { id: true, stockId: true, quantity: true, status: true },
      });
      for (const r of reservations) {
        if (r.status === 'ACTIVE') {
          await tx.inventoryStock.update({
            where: { id: r.stockId },
            data: { quantityReserved: { decrement: r.quantity } },
          });
        }
        await tx.inventoryReservation.update({
          where: { id: r.id },
          data: { status: 'RELEASED', releasedAt: new Date() },
        });
      }
      const deliveryIds = (
        await tx.delivery.findMany({ where: { orderId: { in: ids } }, select: { id: true } })
      ).map((d) => d.id);
      if (deliveryIds.length) {
        await tx.deliveryEvent.deleteMany({ where: { deliveryId: { in: deliveryIds } } });
        await tx.delivery.deleteMany({ where: { orderId: { in: ids } } });
      }
      const paymentIds = (
        await tx.payment.findMany({ where: { orderId: { in: ids } }, select: { id: true } })
      ).map((p) => p.id);
      if (paymentIds.length) {
        await tx.paymentEvent.deleteMany({ where: { paymentId: { in: paymentIds } } });
        await tx.payment.deleteMany({ where: { orderId: { in: ids } } });
      }
      await tx.commission.deleteMany({ where: { orderId: { in: ids } } });
      await tx.orderItem.deleteMany({ where: { orderId: { in: ids } } });
      await tx.order.deleteMany({ where: { id: { in: ids } } });
    });
    return { deleted: ids.length };
  }

  listForCustomer(userId: string) {
    return this.prisma.order.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        orderNumber: true,
        channel: true,
        status: true,
        guestName: true,
        guestPhone: true,
        guestEmail: true,
        shippingAddress: true,
        currency: true,
        subtotal: true,
        deliveryFee: true,
        total: true,
        actualSaleAmount: true,
        createdAt: true,
        updatedAt: true,
        items: {
          select: {
            productName: true,
            variantName: true,
            sku: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
          },
        },
        payments: {
          select: { provider: true, status: true, amount: true, currency: true, createdAt: true },
        },
      },
    });
  }

  listForOperations(status?: string) {
    const supported = [
      'AWAITING_REVIEW',
      'AWAITING_PAYMENT',
      'CONFIRMED',
      'PROCESSING',
      'READY_FOR_DELIVERY',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELED',
      'FAILED',
      'RETURNED',
    ] as const;
    if (status && !supported.includes(status as (typeof supported)[number])) {
      throw new BadRequestException('Unsupported order status');
    }
    return this.prisma.order.findMany({
      where: status ? { status: status as (typeof supported)[number] } : {},
      take: 100,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        channel: true,
        status: true,
        guestName: true,
        guestPhone: true,
        guestEmail: true,
        shippingAddress: true,
        currency: true,
        subtotal: true,
        deliveryFee: true,
        total: true,
        actualSaleAmount: true,
        createdAt: true,
        updatedAt: true,
        customer: { select: { id: true, fullName: true, email: true, phone: true } },
        items: {
          select: {
            productName: true,
            variantName: true,
            sku: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
          },
        },
        payments: {
          select: { provider: true, status: true, amount: true, currency: true, createdAt: true },
        },
        delivery: {
          select: {
            id: true,
            status: true,
            deliveredAt: true,
            zone: { select: { id: true, name: true, city: true } },
            courier: { select: { id: true, fullName: true, phone: true } },
          },
        },
      },
    });
  }

  async createWebWhatsApp(input: CreateWebOrderDto) {
    const order = await this.createOrder(input.items, {
      channel: 'WEB_WHATSAPP',
      status: 'AWAITING_REVIEW',
      guestName: input.guestName.trim(),
      guestPhone: input.guestPhone.trim(),
      ...(input.guestEmail ? { guestEmail: input.guestEmail.trim().toLowerCase() } : {}),
      shippingAddress: {
        city: input.city,
        neighborhood: input.neighborhood,
        ...(input.street ? { street: input.street } : {}),
        ...(input.instructions ? { instructions: input.instructions } : {}),
      },
      allowUnknownDeliveryZone: true,
    });
    const configuredPhone = this.config.get<string>('WHATSAPP_BUSINESS_NUMBER')?.replace(/\D/g, '');
    const phone = configuredPhone?.length === 9 ? `237${configuredPhone}` : configuredPhone;
    const itemLines = order.items
      .map((item) => `${item.quantity} × ${item.productName} (${item.variantName})`)
      .join('\n');
    const message = `Bonjour, je souhaite confirmer la commande ${order.orderNumber} :\n${itemLines}\nTotal indicatif : ${order.total} ${order.currency}.`;
    return {
      ...order,
      whatsAppUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null,
    };
  }

  async createMobile(userId: string, input: CreateMobileOrderDto) {
    const address = await this.prisma.address.findFirst({
      where: { id: input.addressId, userId },
      select: {
        recipientName: true,
        phone: true,
        city: true,
        neighborhood: true,
        street: true,
        instructions: true,
      },
    });
    if (!address) throw new NotFoundException('Address not found');
    return this.createOrder(input.items, {
      channel: 'ANDROID_APP',
      status: 'AWAITING_PAYMENT',
      customerId: userId,
      shippingAddress: address,
    });
  }

  async createAuthenticatedWebOrder(userId: string, input: CreateWebCheckoutDto) {
    const order = await this.createOrder(input.items, {
      channel: 'WEB_WHATSAPP',
      status: 'AWAITING_REVIEW',
      customerId: userId,
      guestName: input.recipientName.trim(),
      guestPhone: input.phone.trim(),
      ...(input.email ? { guestEmail: input.email.trim().toLowerCase() } : {}),
      reserveStock: true,
      allowUnknownDeliveryZone: true,
      shippingAddress: {
        city: input.city.trim(),
        neighborhood: input.neighborhood.trim(),
        ...(input.street ? { street: input.street.trim() } : {}),
        ...(input.instructions ? { instructions: input.instructions.trim() } : {}),
      },
    });
    void this.notifications
      .enqueue({
        userId,
        channel: 'EMAIL',
        template: 'order-received',
        payload: {
          subject: `Commande ${order.orderNumber} reçue`,
          text: `Votre commande ${order.orderNumber} a été reçue. Montant : ${order.total} ${order.currency}. Elle attend la confirmation de notre équipe.`,
        },
      })
      .catch(() =>
        this.logger.warn(`Order confirmation email could not be queued for ${order.id}`),
      );
    const configuredPhone = this.config.get<string>('WHATSAPP_BUSINESS_NUMBER')?.replace(/\D/g, '');
    const phone = configuredPhone?.length === 9 ? `237${configuredPhone}` : configuredPhone;
    const itemLines = order.items
      .map((item) => `${item.quantity} × ${item.productName} (${item.variantName})`)
      .join('\n');
    const message = `Bonjour, je souhaite confirmer la commande ${order.orderNumber} :\n${itemLines}\nTotal indicatif : ${order.total} ${order.currency}.`;
    return {
      ...order,
      whatsAppUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null,
    };
  }

  async confirmWebOrder(orderId: string, actorId: string, note?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: { id: true, orderNumber: true, channel: true, status: true },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.channel !== 'WEB_WHATSAPP' || order.status !== 'AWAITING_REVIEW') {
        throw new ConflictException('Only web WhatsApp orders awaiting review can be confirmed');
      }
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'CONFIRMED',
          confirmedById: actorId,
          confirmedAt: new Date(),
          ...(note ? { confirmationNote: note } : {}),
        },
        select: { id: true, orderNumber: true, status: true, confirmedAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'order.web.confirmed',
          entityType: 'order',
          entityId: order.id,
          metadata: { orderNumber: order.orderNumber, ...(note ? { note } : {}) },
        },
      });
      return updated;
    });
  }

  async markWhatsAppDelivered(orderId: string, actorId: string, actualSaleAmount: number) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNumber: true,
          channel: true,
          status: true,
          guestPhone: true,
          customer: { select: { phone: true } },
          items: { select: { productName: true, variantName: true, quantity: true } },
        },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (
        order.channel !== 'WEB_WHATSAPP' ||
        order.status === 'CANCELED' ||
        order.status === 'DELIVERED'
      ) {
        throw new ConflictException('Only an open WhatsApp order can be marked delivered');
      }
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: 'DELIVERED', actualSaleAmount: new Prisma.Decimal(actualSaleAmount) },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          actualSaleAmount: true,
          currency: true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'order.whatsapp.delivered',
          entityType: 'order',
          entityId: order.id,
          metadata: { orderNumber: order.orderNumber, actualSaleAmount },
        },
      });
      const rawPhone = (order.guestPhone ?? order.customer?.phone ?? '').replace(/\D/g, '');
      const phone = rawPhone.length === 9 ? `237${rawPhone}` : rawPhone;
      const invoiceText = [
        `FACTURE ALLZ — ${updated.orderNumber}`,
        `Commande livrée.`,
        ...order.items.map(
          (item) => `${item.quantity} × ${item.productName} (${item.variantName})`,
        ),
        `Montant final : ${updated.actualSaleAmount?.toFixed(0) ?? actualSaleAmount} ${updated.currency}.`,
        `Merci pour votre achat !`,
      ].join('\n');
      return {
        ...updated,
        invoiceWhatsAppUrl: phone
          ? `https://wa.me/${phone}?text=${encodeURIComponent(invoiceText)}`
          : null,
      };
    });
  }

  private async createOrder(
    items: { variantId: string; quantity: number }[],
    context: {
      channel: 'WEB_WHATSAPP' | 'ANDROID_APP';
      status: 'AWAITING_REVIEW' | 'AWAITING_PAYMENT';
      customerId?: string;
      guestName?: string;
      guestPhone?: string;
      guestEmail?: string;
      reserveStock?: boolean;
      allowUnknownDeliveryZone?: boolean;
      shippingAddress: Prisma.InputJsonValue;
    },
  ) {
    const ids = items.map(({ variantId }) => variantId);
    if (new Set(ids).size !== ids.length)
      throw new BadRequestException('Each product variant can appear only once');
    const order = await this.prisma.$transaction(
      async (tx) => {
        const city =
          typeof context.shippingAddress === 'object' &&
          !Array.isArray(context.shippingAddress) &&
          context.shippingAddress !== null &&
          'city' in context.shippingAddress
            ? context.shippingAddress.city
            : undefined;
        if (typeof city !== 'string' || !city.trim())
          throw new BadRequestException('Delivery city is required');
        const zone = await tx.deliveryZone.findFirst({
          where: { city: { equals: city.trim(), mode: 'insensitive' }, isActive: true },
          orderBy: { code: 'asc' },
        });
        if (!zone && !context.allowUnknownDeliveryZone)
          throw new BadRequestException('Delivery is not available in this city');
        const variants = await tx.productVariant.findMany({
          where: { id: { in: ids }, isActive: true, product: { status: 'ACTIVE' } },
          include: { product: true },
        });
        if (variants.length !== ids.length)
          throw new BadRequestException('One or more items are unavailable');
        const byId = new Map(variants.map((variant) => [variant.id, variant]));
        let subtotal = new Prisma.Decimal(0);
        const lines = items.map(({ variantId, quantity }) => {
          const variant = byId.get(variantId)!;
          const price = variant.priceOverride ?? variant.product.price;
          const lineTotal = price.mul(quantity);
          subtotal = subtotal.add(lineTotal);
          return {
            variantId,
            quantity,
            productName: variant.product.name,
            variantName: variant.name,
            sku: variant.sku,
            unitPrice: price,
            lineTotal,
          };
        });
        const order = await tx.order.create({
          data: {
            orderNumber: `ALLZ-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`,
            channel: context.channel,
            status: context.status,
            currency: 'XAF',
            subtotal,
            deliveryFee: zone?.fee ?? new Prisma.Decimal(0),
            total: subtotal.add(zone?.fee ?? new Prisma.Decimal(0)),
            shippingAddress: context.shippingAddress,
            ...(context.customerId ? { customerId: context.customerId } : {}),
            ...(context.guestName ? { guestName: context.guestName } : {}),
            ...(context.guestPhone ? { guestPhone: context.guestPhone } : {}),
            ...(context.guestEmail ? { guestEmail: context.guestEmail } : {}),
            items: { create: lines },
          },
          select: {
            id: true,
            orderNumber: true,
            channel: true,
            status: true,
            currency: true,
            subtotal: true,
            deliveryFee: true,
            total: true,
            shippingAddress: true,
            createdAt: true,
            guestName: true,
            guestPhone: true,
            guestEmail: true,
            customer: { select: { fullName: true, email: true, phone: true } },
            items: {
              select: {
                variantId: true,
                productName: true,
                variantName: true,
                sku: true,
                quantity: true,
                unitPrice: true,
                lineTotal: true,
              },
            },
          },
        });

        if (context.channel === 'ANDROID_APP' || context.reserveStock) {
          const expiresAt = new Date(
            Date.now() + (context.channel === 'ANDROID_APP' ? 20 : 24 * 60) * 60 * 1000,
          );
          for (const line of lines) {
            const trackedStock = await tx.inventoryStock.findFirst({
              where: { variantId: line.variantId },
              select: { id: true },
            });
            if (!trackedStock) continue;
            const stocks = await tx.$queryRaw<
              { id: string; warehouseId: string; available: number }[]
            >`
            SELECT id, warehouse_id AS "warehouseId", quantity_on_hand - quantity_reserved AS available
            FROM inventory_stocks
            WHERE variant_id = ${line.variantId}::uuid AND quantity_on_hand > quantity_reserved
            ORDER BY id FOR UPDATE`;
            let remaining = line.quantity;
            for (const stock of stocks) {
              const reserved = Math.min(remaining, Number(stock.available));
              if (reserved <= 0) continue;
              await tx.inventoryStock.update({
                where: { id: stock.id },
                data: { quantityReserved: { increment: reserved } },
              });
              await tx.inventoryReservation.create({
                data: {
                  orderId: order.id,
                  stockId: stock.id,
                  variantId: line.variantId,
                  warehouseId: stock.warehouseId,
                  quantity: reserved,
                  expiresAt,
                },
              });
              await tx.stockMovement.create({
                data: {
                  stockId: stock.id,
                  variantId: line.variantId,
                  warehouseId: stock.warehouseId,
                  type: 'RESERVATION',
                  quantity: reserved,
                  reason: `Android order ${order.orderNumber}`,
                  referenceType: 'order',
                  referenceId: order.id,
                  ...(context.customerId ? { actorId: context.customerId } : {}),
                },
              });
              remaining -= reserved;
              if (remaining === 0) break;
            }
            if (remaining > 0)
              throw new BadRequestException(`Insufficient available stock for ${line.sku}`);
          }
        }
        return order;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    void this.notifyAdministrators(order).catch(() =>
      this.logger.warn(`Administrator order email could not be queued for ${order.id}`),
    );
    void this.notifyStockOutForVariants(ids).catch(() =>
      this.logger.warn(`Stock alert could not be checked for order ${order.id}`),
    );
    return order;
  }

  private async notifyStockOutForVariants(variantIds: string[]) {
    if (!variantIds.length) return;
    const admins = await this.prisma.user.findMany({
      where: { status: 'ACTIVE', roles: { some: { role: { code: 'ADMIN' } } } },
      select: { id: true },
    });
    if (!admins.length) return;
    for (const variantId of variantIds) {
      const [stockAggregate, soldAggregate, variant] = await Promise.all([
        this.prisma.inventoryStock.aggregate({
          where: { variantId },
          _sum: { quantityOnHand: true },
          _max: { reorderLevel: true },
        }),
        this.prisma.orderItem.aggregate({
          where: {
            variantId,
            order: { status: { notIn: ['CANCELED', 'FAILED', 'RETURNED'] } },
          },
          _sum: { quantity: true },
        }),
        this.prisma.productVariant.findUnique({
          where: { id: variantId },
          select: { sku: true, name: true, product: { select: { name: true } } },
        }),
      ]);
      if (!variant) continue;
      const remaining = Math.max(
        0,
        (stockAggregate._sum.quantityOnHand ?? 0) - (soldAggregate._sum.quantity ?? 0),
      );
      const threshold = Math.max(5, stockAggregate._max.reorderLevel ?? 0);
      if (remaining > threshold) continue;
      const recent = await this.prisma.notification.findFirst({
        where: {
          template: 'stock-out',
          createdAt: { gte: new Date(Date.now() - 12 * 60 * 60 * 1000) },
          payload: { path: ['variantId'], equals: variantId },
        },
        select: { id: true },
      });
      if (recent) continue;
      const type = remaining <= 0 ? 'RUPTURE DE STOCK' : 'STOCK BAS';
      const message = `${type}: ${variant.product.name} — ${variant.name} (${variant.sku}) : ${remaining} restant(s). Seuil d'alerte : ${threshold}.`;
      await this.prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          channel: 'PUSH',
          status: 'SENT',
          sentAt: new Date(),
          template: 'stock-out',
          payload: {
            variantId,
            sku: variant.sku,
            variantName: variant.name,
            productName: variant.product.name,
            remaining,
            threshold,
            message,
          },
        })),
      });
    }
  }

  private async notifyAdministrators(order: {
    id: string;
    orderNumber: string;
    status: string;
    channel: string;
    currency: string;
    subtotal: Prisma.Decimal;
    deliveryFee: Prisma.Decimal;
    total: Prisma.Decimal;
    shippingAddress: Prisma.JsonValue;
    createdAt: Date;
    guestName: string | null;
    guestPhone: string | null;
    guestEmail: string | null;
    customer: { fullName: string; email: string; phone: string | null } | null;
    items: Array<{
      productName: string;
      variantName: string;
      sku: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }>;
  }) {
    const admins = await this.prisma.user.findMany({
      where: { status: 'ACTIVE', roles: { some: { role: { code: 'ADMIN' } } } },
      select: { id: true, email: true },
    });
    const address =
      order.shippingAddress &&
      typeof order.shippingAddress === 'object' &&
      !Array.isArray(order.shippingAddress)
        ? (order.shippingAddress as Record<string, Prisma.JsonValue>)
        : {};
    const customerName = order.customer?.fullName ?? order.guestName ?? 'Non renseigné';
    const customerEmail = order.customer?.email ?? order.guestEmail ?? 'Non renseigné';
    const customerPhone = order.customer?.phone ?? order.guestPhone ?? 'Non renseigné';
    const city = typeof address.city === 'string' ? address.city : 'Non renseignée';
    const neighborhood =
      typeof address.neighborhood === 'string' ? address.neighborhood : 'Non renseigné';
    const street = typeof address.street === 'string' ? address.street : '';
    const recipient =
      typeof address.recipientName === 'string' ? address.recipientName : customerName;
    const instructions = typeof address.instructions === 'string' ? address.instructions : '';
    const itemRows = order.items.map((item) => ({
      title: `${item.productName} — ${item.variantName}`,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toFixed(0),
      lineTotal: item.lineTotal.toFixed(0),
    }));
    const text = [
      `Nouvelle commande ${order.orderNumber}`,
      `État : ${order.status} | Canal : ${order.channel}`,
      `Client : ${customerName}`,
      `E-mail : ${customerEmail}`,
      `Téléphone : ${customerPhone}`,
      `Livraison : ${city}, ${neighborhood}${street ? `, ${street}` : ''}`,
      `Destinataire : ${recipient}`,
      ...(instructions ? [`Instructions : ${instructions}`] : []),
      'Articles :',
      ...itemRows.map(
        (item) =>
          `- ${item.title} (SKU ${item.sku}) × ${item.quantity} | ${item.unitPrice} ${order.currency} / unité | ${item.lineTotal} ${order.currency}`,
      ),
      `Sous-total : ${order.subtotal.toFixed(0)} ${order.currency}`,
      `Livraison : ${order.deliveryFee.toFixed(0)} ${order.currency}`,
      `TOTAL : ${order.total.toFixed(0)} ${order.currency}`,
      `Créée le : ${order.createdAt.toISOString()}`,
      `ID : ${order.id}`,
    ].join('\n');
    const escapeHtml = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (character) =>
          ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
      );
    const rows = itemRows
      .map(
        (item) =>
          `<tr><td>${escapeHtml(item.title)}<br><small>SKU ${escapeHtml(item.sku)}</small></td><td>${item.quantity}</td><td>${item.unitPrice} ${escapeHtml(order.currency)}</td><td>${item.lineTotal} ${escapeHtml(order.currency)}</td></tr>`,
      )
      .join('');
    const html = `<main style="font-family:Arial,sans-serif;max-width:720px;margin:auto;color:#202124"><h1>Nouvelle commande ${escapeHtml(order.orderNumber)}</h1><p><b>État :</b> ${escapeHtml(order.status)} &nbsp; <b>Canal :</b> ${escapeHtml(order.channel)}</p><h2>Client</h2><p>${escapeHtml(customerName)}<br>${escapeHtml(customerEmail)}<br>${escapeHtml(customerPhone)}</p><h2>Adresse de livraison</h2><p>Destinataire : ${escapeHtml(recipient)}<br>${escapeHtml(city)} — ${escapeHtml(neighborhood)}${street ? `<br>${escapeHtml(street)}` : ''}${instructions ? `<br>Instructions : ${escapeHtml(instructions)}` : ''}</p><h2>Articles</h2><table style="width:100%;border-collapse:collapse" border="1" cellpadding="8"><thead><tr><th>Produit</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><p>Sous-total : ${order.subtotal.toFixed(0)} ${escapeHtml(order.currency)}<br>Livraison : ${order.deliveryFee.toFixed(0)} ${escapeHtml(order.currency)}</p><h2>Total : ${order.total.toFixed(0)} ${escapeHtml(order.currency)}</h2><p>Créée le ${escapeHtml(order.createdAt.toISOString())}<br>ID : ${escapeHtml(order.id)}</p></main>`;
    await Promise.all(
      admins.map((admin) =>
        this.notifications.enqueue({
          userId: admin.id,
          channel: 'EMAIL',
          template: 'admin-new-order',
          payload: {
            to: admin.email,
            subject: `Nouvelle commande ${order.orderNumber}`,
            text,
            html,
          },
        }),
      ),
    );
  }
}
