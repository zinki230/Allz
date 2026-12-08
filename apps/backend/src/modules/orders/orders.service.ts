import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { CreateMobileOrderDto, CreateWebOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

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
        currency: true,
        subtotal: true,
        deliveryFee: true,
        total: true,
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
    });
    const phone = this.config.get<string>('WHATSAPP_BUSINESS_NUMBER')?.replace(/\D/g, '');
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

  private async createOrder(
    items: { variantId: string; quantity: number }[],
    context: {
      channel: 'WEB_WHATSAPP' | 'ANDROID_APP';
      status: 'AWAITING_REVIEW' | 'AWAITING_PAYMENT';
      customerId?: string;
      guestName?: string;
      guestPhone?: string;
      guestEmail?: string;
      shippingAddress: Prisma.InputJsonValue;
    },
  ) {
    const ids = items.map(({ variantId }) => variantId);
    if (new Set(ids).size !== ids.length)
      throw new BadRequestException('Each product variant can appear only once');
    return this.prisma.$transaction(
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
        if (!zone) throw new BadRequestException('Delivery is not available in this city');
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
            deliveryFee: zone.fee,
            total: subtotal.add(zone.fee),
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
            createdAt: true,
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

        if (context.channel === 'ANDROID_APP') {
          const expiresAt = new Date(Date.now() + 20 * 60 * 1000);
          for (const line of lines) {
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
  }
}
