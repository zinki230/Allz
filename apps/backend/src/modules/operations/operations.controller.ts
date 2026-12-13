import {
  Body,
  BadRequestException,
  Controller,
  ConflictException,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import type { Request } from 'express';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Permissions } from '../auth/guards/permissions.decorator';
import { Roles } from '../auth/guards/roles.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { OrdersService } from '../orders/orders.service';

class CartLineDto {
  @IsUUID() variantId!: string;
  @IsInt() @Min(1) quantity!: number;
}
class StockDto {
  @IsUUID() variantId!: string;
  @IsUUID() warehouseId!: string;
  @IsInt() @Min(0) quantity!: number;
  @IsString() @MaxLength(300) reason!: string;
}
class WarehouseDto {
  @IsString() @MaxLength(60) code!: string;
  @IsString() @MaxLength(160) name!: string;
  @IsString() @MaxLength(120) city!: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
}
class ZoneDto {
  @IsString() @MaxLength(60) code!: string;
  @IsString() @MaxLength(120) name!: string;
  @IsString() @MaxLength(120) city!: string;
  @IsInt() @Min(0) fee!: number;
}
class StatusDto {
  @IsIn([
    'TO_PREPARE',
    'READY',
    'ASSIGNED',
    'IN_TRANSIT',
    'DELIVERED',
    'FAILED',
    'CANCELED',
    'RETURNED',
    'APPROVED',
    'PAID',
  ])
  status!: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
class UserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED']) status!: 'ACTIVE' | 'SUSPENDED';
}
class RoleDto {
  @IsUUID() roleId!: string;
}
class AffiliateDto {
  @IsUUID() userId!: string;
  @IsString() @MaxLength(40) code!: string;
  @IsInt() @Min(0) commissionRate!: number;
}
class AttributionDto {
  @IsString() @MaxLength(40) code!: string;
}
class CheckoutDto {
  @IsUUID() addressId!: string;
}
class DeliveryCreateDto {
  @IsUUID() zoneId!: string;
  @IsOptional() @IsUUID() courierId?: string;
}
class NotificationDto {
  @IsOptional() @IsUUID() userId?: string;
  @IsIn(['EMAIL', 'SMS', 'PUSH', 'WHATSAPP']) channel!: 'EMAIL' | 'SMS' | 'PUSH' | 'WHATSAPP';
  @IsString() @MaxLength(120) template!: string;
  @IsObject() payload!: Record<string, unknown>;
}

@ApiTags('operations')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
@Controller()
export class OperationsController {
  constructor(
    @Inject(PrismaService) private readonly db: PrismaService,
    @Inject(OrdersService) private readonly orders: OrdersService,
  ) {}

  @Get('cart')
  async getCart(@Req() req: Request & { user: AuthenticatedUser }) {
    const cart = await this.db.cart.findFirst({
      where: { userId: req.user.id },
      include: { items: { include: { variant: { include: { product: true, stocks: true } } } } },
    });
    if (!cart) return { items: [] };
    return {
      id: cart.id,
      items: cart.items.map(({ variant, quantity }) => ({
        variantId: variant.id,
        sku: variant.sku,
        product: variant.product.name,
        variantName: variant.name,
        quantity,
        unitPrice: variant.priceOverride ?? variant.product.price,
        available: variant.stocks.reduce((n, s) => n + s.quantityOnHand - s.quantityReserved, 0),
      })),
    };
  }

  @Post('cart/items')
  async putCartLine(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: CartLineDto) {
    const variant = await this.db.productVariant.findFirst({
      where: { id: body.variantId, isActive: true, product: { status: 'ACTIVE' } },
    });
    if (!variant) throw new NotFoundException('Variant unavailable');
    const cart = await this.db.cart.upsert({
      where: { guestKey: `user:${req.user.id}` },
      create: { userId: req.user.id, guestKey: `user:${req.user.id}` },
      update: {},
    });
    return this.db.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: body.variantId } },
      create: { cartId: cart.id, variantId: body.variantId, quantity: body.quantity },
      update: { quantity: body.quantity },
    });
  }

  @Patch('cart/items/:variantId')
  async updateCartLine(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('variantId') variantId: string,
    @Body() body: CartLineDto,
  ) {
    if (body.variantId !== variantId) throw new BadRequestException('Variant mismatch');
    const cart = await this.db.cart.findFirst({ where: { userId: req.user.id } });
    if (!cart) throw new NotFoundException('Cart not found');
    return this.db.cartItem.update({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      data: { quantity: body.quantity },
    });
  }

  @Post('cart/checkout')
  async checkoutCart(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: CheckoutDto) {
    const [cart, address] = await Promise.all([
      this.db.cart.findFirst({ where: { userId: req.user.id }, include: { items: true } }),
      this.db.address.findFirst({ where: { id: body.addressId, userId: req.user.id } }),
    ]);
    if (!cart?.items.length || !address)
      throw new BadRequestException('Cart or address unavailable');
    const lines = cart.items.map(({ variantId, quantity }) => ({ variantId, quantity }));
    const result = await this.orders.createMobile(req.user.id, {
      addressId: body.addressId,
      items: lines,
    });
    await this.db.cartItem.deleteMany({ where: { cartId: cart.id } });
    return result;
  }

  @Get('admin/users')
  @Roles('ADMIN')
  @Permissions('users:manage')
  listUsers(@Query('search') search?: string) {
    return this.db.user.findMany({
      where: search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { fullName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {},
      take: 100,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        status: true,
        createdAt: true,
        roles: { select: { role: { select: { id: true, code: true, name: true } } } },
      },
    });
  }

  @Patch('admin/users/:id/status')
  @Roles('ADMIN')
  @Permissions('users:manage')
  async setUserStatus(
    @Param('id') id: string,
    @Body() body: UserStatusDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    if (id === req.user.id && body.status === 'SUSPENDED')
      throw new ConflictException('Administrators cannot suspend their own account');
    const user = await this.db.user.update({
      where: { id },
      data: { status: body.status },
      select: { id: true, status: true },
    });
    await this.db.userSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit(req.user.id, 'user.status.changed', 'user', id, { status: body.status });
    return user;
  }

  @Post('admin/users/:id/roles')
  @Roles('ADMIN')
  @Permissions('users:manage')
  async grantRole(
    @Param('id') id: string,
    @Body() body: RoleDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const result = await this.db.userRole.create({
      data: { userId: id, roleId: body.roleId, assignedBy: req.user.id },
    });
    await this.audit(req.user.id, 'user.role.granted', 'user', id, { roleId: body.roleId });
    return result;
  }

  @Get('admin/inventory')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:read')
  inventory() {
    return this.db.inventoryStock.findMany({
      include: {
        variant: { select: { sku: true, name: true } },
        warehouse: { select: { code: true, name: true } },
      },
      orderBy: [{ warehouseId: 'asc' }, { variantId: 'asc' }],
    });
  }

  @Post('admin/warehouses')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  createWarehouse(@Body() b: WarehouseDto, @Req() req: Request & { user: AuthenticatedUser }) {
    return this.db.warehouse.create({
      data: {
        code: b.code,
        name: b.name,
        city: b.city,
        ...(b.address ? { address: b.address } : {}),
        managerId: req.user.id,
      },
    });
  }

  @Post('admin/inventory/adjust')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  async adjustStock(@Body() b: StockDto, @Req() req: Request & { user: AuthenticatedUser }) {
    if (!b.quantity) throw new BadRequestException('Quantity must be greater than zero');
    return this.db.$transaction(async (tx) => {
      const stock = await tx.inventoryStock.upsert({
        where: { variantId_warehouseId: { variantId: b.variantId, warehouseId: b.warehouseId } },
        create: { variantId: b.variantId, warehouseId: b.warehouseId, quantityOnHand: b.quantity },
        update: { quantityOnHand: { increment: b.quantity } },
      });
      const movement = await tx.stockMovement.create({
        data: {
          stockId: stock.id,
          variantId: b.variantId,
          warehouseId: b.warehouseId,
          type: 'RECEIPT',
          quantity: b.quantity,
          reason: b.reason,
          actorId: req.user.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: 'inventory.received',
          entityType: 'stock',
          entityId: stock.id,
          metadata: { quantity: b.quantity, reason: b.reason },
        },
      });
      return { stock, movement };
    });
  }

  @Post('admin/delivery-zones')
  @Roles('ADMIN', 'DELIVERY_MANAGER')
  @Permissions('delivery:write')
  createZone(@Body() b: ZoneDto, @Req() req: Request & { user: AuthenticatedUser }) {
    return this.db.deliveryZone.create({
      data: { code: b.code, name: b.name, city: b.city, fee: b.fee, createdById: req.user.id },
    });
  }

  @Post('admin/orders/:id/delivery')
  @Roles('ADMIN', 'DELIVERY_MANAGER')
  @Permissions('delivery:write')
  async createDelivery(
    @Param('id') id: string,
    @Body() b: DeliveryCreateDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const delivery = await this.db.delivery.create({
      data: {
        orderId: id,
        zoneId: b.zoneId,
        ...(b.courierId ? { courierId: b.courierId } : {}),
        events: { create: { toStatus: 'TO_PREPARE', actorId: req.user.id } },
      },
    });
    await this.audit(req.user.id, 'delivery.created', 'delivery', delivery.id);
    return delivery;
  }

  @Patch('admin/deliveries/:id/status')
  @Roles('ADMIN', 'DELIVERY_MANAGER', 'COURIER')
  @Permissions('delivery:update')
  async deliveryStatus(
    @Param('id') id: string,
    @Body() b: StatusDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const allowed: Record<string, string[]> = {
      TO_PREPARE: ['READY', 'CANCELED'],
      READY: ['ASSIGNED', 'CANCELED'],
      ASSIGNED: ['IN_TRANSIT', 'FAILED'],
      IN_TRANSIT: ['DELIVERED', 'FAILED', 'RETURNED'],
    };
    return this.db.$transaction(async (tx) => {
      const old = await tx.delivery.findUnique({ where: { id } });
      if (!old) throw new NotFoundException('Delivery not found');
      if (!allowed[old.status]?.includes(b.status))
        throw new ConflictException('Invalid delivery status transition');
      if (req.user.roles.includes('COURIER') && old.courierId !== req.user.id)
        throw new ConflictException('Not assigned to this courier');
      const next = await tx.delivery.update({
        where: { id },
        data: {
          status: b.status as never,
          ...(b.status === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
        },
      });
      await tx.deliveryEvent.create({
        data: {
          deliveryId: id,
          actorId: req.user.id,
          fromStatus: old.status,
          toStatus: b.status as never,
          ...(b.note ? { note: b.note } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: 'delivery.status.changed',
          entityType: 'delivery',
          entityId: id,
          metadata: { from: old.status, to: b.status },
        },
      });
      return next;
    });
  }

  @Post('admin/affiliates')
  @Roles('ADMIN', 'AFFILIATE_MANAGER')
  @Permissions('affiliates:write')
  createAffiliate(@Body() b: AffiliateDto, @Req() req: Request & { user: AuthenticatedUser }) {
    if (b.commissionRate > 10000)
      throw new BadRequestException('Commission rate is basis points; max 10000');
    return this.db.affiliateProfile.create({
      data: {
        ...(b.userId ? { userId: b.userId } : {}),
        code: b.code,
        commissionRate: new Prisma.Decimal(b.commissionRate).div(10000),
        managedById: req.user.id,
      },
    });
  }

  @Post('affiliate/attribute')
  @UseGuards(AccessTokenGuard)
  async attribute(@Req() req: Request & { user: AuthenticatedUser }, @Body() b: AttributionDto) {
    const profile = await this.db.affiliateProfile.findFirst({
      where: { code: b.code, isActive: true },
    });
    if (!profile || profile.userId === req.user.id)
      throw new BadRequestException('Affiliate code unavailable');
    return this.db.affiliateAttribution.create({
      data: { affiliateId: profile.id, referredUserId: req.user.id },
    });
  }

  @Get('admin/reports/orders')
  @Roles('ADMIN', 'REPORTS_MANAGER')
  @Permissions('reports:read')
  async orderReport(@Query('from') from?: string, @Query('to') to?: string) {
    const range = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
    const [orders, status] = await Promise.all([
      this.db.order.findMany({
        where: { createdAt: range },
        select: { status: true, total: true, currency: true, createdAt: true },
      }),
      this.db.order.groupBy({
        by: ['status'],
        where: { createdAt: range },
        _count: { _all: true },
        _sum: { total: true },
      }),
    ]);
    return { count: orders.length, byStatus: status, generatedAt: new Date().toISOString() };
  }

  @Get('admin/notifications')
  @Roles('ADMIN', 'SUPPORT')
  @Permissions('notifications:read')
  notifications() {
    return this.db.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        userId: true,
        channel: true,
        status: true,
        template: true,
        sentAt: true,
        failureCode: true,
        createdAt: true,
      },
    });
  }

  @Post('admin/notifications')
  @Roles('ADMIN', 'SUPPORT')
  @Permissions('notifications:write')
  queueNotification(@Body() b: NotificationDto) {
    return this.db.notification.create({
      data: {
        ...(b.userId ? { userId: b.userId } : {}),
        channel: b.channel,
        template: b.template,
        payload: b.payload as Prisma.InputJsonObject,
      },
    });
  }

  @Get('admin/commissions')
  @Roles('ADMIN', 'AFFILIATE_MANAGER')
  @Permissions('affiliates:read')
  commissions() {
    return this.db.commission.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        affiliate: { select: { code: true } },
        order: { select: { orderNumber: true, status: true } },
      },
    });
  }

  @Patch('admin/commissions/:id')
  @Roles('ADMIN', 'AFFILIATE_MANAGER')
  @Permissions('affiliates:write')
  async commissionStatus(
    @Param('id') id: string,
    @Body() b: StatusDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    if (!['APPROVED', 'PAID', 'CANCELED'].includes(b.status))
      throw new BadRequestException('Invalid commission status');
    const current = await this.db.commission.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!current) throw new NotFoundException('Commission not found');
    const allowed =
      current.status === 'PENDING'
        ? ['APPROVED', 'CANCELED']
        : current.status === 'APPROVED'
          ? ['PAID', 'CANCELED']
          : [];
    if (!allowed.includes(b.status))
      throw new ConflictException('Invalid commission status transition');
    const data = {
      status: b.status as 'APPROVED' | 'PAID' | 'CANCELED',
      ...(b.status === 'APPROVED' ? { approvedAt: new Date() } : {}),
      ...(b.status === 'PAID' ? { paidAt: new Date() } : {}),
    };
    const result = await this.db.commission.update({ where: { id }, data });
    await this.audit(req.user.id, 'commission.status.changed', 'commission', id, {
      status: b.status,
    });
    return result;
  }

  private audit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: object,
  ) {
    return this.db.auditLog.create({
      data: { actorId, action, entityType, entityId, ...(metadata ? { metadata } : {}) },
    });
  }
}
