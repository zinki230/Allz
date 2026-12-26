import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CartsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async get(userId: string) {
    const cart = await this.getOrCreate(userId);
    return this.read(cart.id);
  }

  async setItem(userId: string, variantId: string, quantity: number) {
    if (quantity < 1 || quantity > 99)
      throw new BadRequestException('Quantity must be between 1 and 99');
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, isActive: true, product: { status: 'ACTIVE' } },
      select: { id: true },
    });
    if (!variant) throw new NotFoundException('Product variant is unavailable');
    const cart = await this.getOrCreate(userId);
    await this.prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      create: { cartId: cart.id, variantId, quantity },
      update: { quantity },
    });
    return this.read(cart.id);
  }

  async removeItem(userId: string, variantId: string) {
    const cart = await this.prisma.cart.findFirst({ where: { userId }, select: { id: true } });
    if (!cart) return { items: [] };
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
    return this.read(cart.id);
  }

  private read(cartId: string) {
    return this.prisma.cart.findUniqueOrThrow({
      where: { id: cartId },
      select: {
        id: true,
        updatedAt: true,
        items: {
          orderBy: { createdAt: 'asc' },
          select: {
            variantId: true,
            quantity: true,
            variant: {
              select: {
                id: true,
                name: true,
                sku: true,
                attributes: true,
                priceOverride: true,
                product: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                    price: true,
                    currency: true,
                    images: { orderBy: { sortOrder: 'asc' }, select: { url: true, altText: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  private async getOrCreate(userId: string) {
    const existing = await this.prisma.cart.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true },
    });
    return existing ?? this.prisma.cart.create({ data: { userId }, select: { id: true } });
  }
}
