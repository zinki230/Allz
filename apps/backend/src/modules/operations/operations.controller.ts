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
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiProperty, ApiTags } from '@nestjs/swagger';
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
import { NotificationsService } from '../notifications/notifications.service';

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
class ReportPeriodDto {
  @IsIn(['day', 'week', 'month', 'quarter', 'semester', 'year'])
  period!: 'day' | 'week' | 'month' | 'quarter' | 'semester' | 'year';
}
class ReportSeriesPointDto {
  @ApiProperty() label!: string;
  @ApiProperty() orders!: number;
  @ApiProperty() revenue!: number;
}
class ReportStockDto {
  @ApiProperty() onHand!: number;
  @ApiProperty() reserved!: number;
  @ApiProperty() available!: number;
  @ApiProperty() lowStockVariants!: number;
}
class ReportSummaryDto {
  @ApiProperty({ enum: ['day', 'week', 'month', 'quarter', 'semester', 'year'] }) period!: string;
  @ApiProperty() from!: string;
  @ApiProperty() to!: string;
  @ApiProperty() orderCount!: number;
  @ApiProperty() deliveredCount!: number;
  @ApiProperty() revenue!: number;
  @ApiProperty() unitsSold!: number;
  @ApiProperty({ type: ReportStockDto }) stock!: ReportStockDto;
  @ApiProperty({ type: [ReportSeriesPointDto] }) series!: ReportSeriesPointDto[];
  @ApiProperty() generatedAt!: string;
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
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService,
  ) {}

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

  @Get('admin/roles')
  @Roles('ADMIN')
  @Permissions('users:manage')
  listRoles() {
    return this.db.role.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true },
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

  @Get('admin/warehouses')
  @Roles('ADMIN', 'PRODUCT_MANAGER', 'INVENTORY_MANAGER')
  warehouses() {
    return this.db.warehouse.findMany({
      where: { isActive: true },
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
      select: { id: true, code: true, name: true, city: true },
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

  @Get('courier/deliveries')
  @Roles('COURIER')
  @Permissions('delivery:read')
  courierDeliveries(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.db.delivery.findMany({
      where: { courierId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        status: true,
        deliveredAt: true,
        createdAt: true,
        updatedAt: true,
        zone: { select: { id: true, name: true, city: true, fee: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            guestName: true,
            guestPhone: true,
            guestEmail: true,
            shippingAddress: true,
            currency: true,
            total: true,
            items: {
              select: { productName: true, variantName: true, sku: true, quantity: true },
            },
            customer: { select: { fullName: true, email: true, phone: true } },
          },
        },
        events: {
          orderBy: { createdAt: 'asc' },
          select: { fromStatus: true, toStatus: true, note: true, createdAt: true },
        },
      },
    });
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

  @Get('admin/reports/summary')
  @ApiQuery({ name: 'period', enum: ['day', 'week', 'month', 'quarter', 'semester', 'year'] })
  @ApiOkResponse({ type: ReportSummaryDto })
  @Roles('ADMIN', 'REPORTS_MANAGER')
  @Permissions('reports:read')
  async businessSummary(@Query() query: ReportPeriodDto) {
    const now = new Date();
    const start = new Date(now);
    let bucketCount: number;
    if (query.period === 'day') {
      start.setUTCHours(0, 0, 0, 0);
      bucketCount = 24;
    } else if (query.period === 'week') {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
      bucketCount = 7;
    } else if (query.period === 'month') {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCDate(1);
      bucketCount = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
    } else if (query.period === 'quarter') {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCDate(1);
      start.setUTCMonth(Math.floor(now.getUTCMonth() / 3) * 3);
      bucketCount = Math.round(
        (Date.UTC(now.getUTCFullYear(), start.getUTCMonth() + 3, 1) - start.getTime()) / 86_400_000,
      );
    } else if (query.period === 'semester') {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCDate(1);
      start.setUTCMonth(Math.floor(now.getUTCMonth() / 6) * 6);
      bucketCount = Math.round(
        (Date.UTC(now.getUTCFullYear(), start.getUTCMonth() + 6, 1) - start.getTime()) / 86_400_000,
      );
    } else {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCMonth(0, 1);
      bucketCount = 12;
    }
    const [orders, stockRows] = await Promise.all([
      this.db.order.findMany({
        where: { createdAt: { gte: start, lte: now } },
        select: {
          createdAt: true,
          status: true,
          actualSaleAmount: true,
          items: { select: { quantity: true } },
        },
      }),
      this.db.inventoryStock.findMany({
        select: {
          variantId: true,
          quantityOnHand: true,
          quantityReserved: true,
          reorderLevel: true,
        },
      }),
    ]);
    const series = Array.from({ length: bucketCount }, (_, index) => ({
      label:
        query.period === 'year'
          ? new Date(Date.UTC(now.getUTCFullYear(), index, 1)).toLocaleDateString('fr-FR', {
              month: 'short',
              timeZone: 'UTC',
            })
          : query.period === 'day'
            ? `${String(index).padStart(2, '0')}h`
            : new Date(start.getTime() + index * 86_400_000).toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                timeZone: 'UTC',
              }),
      orders: 0,
      revenue: 0,
    }));
    for (const order of orders) {
      const index =
        query.period === 'year'
          ? order.createdAt.getUTCMonth()
          : query.period === 'day'
            ? order.createdAt.getUTCHours()
            : Math.floor((order.createdAt.getTime() - start.getTime()) / 86_400_000);
      const point = series[index];
      if (!point) continue;
      point.orders += 1;
      if (order.status === 'DELIVERED' && order.actualSaleAmount) {
        point.revenue += Number(order.actualSaleAmount);
      }
    }
    const delivered = orders.filter((order) => order.status === 'DELIVERED');
    const onHand = stockRows.reduce((sum, row) => sum + row.quantityOnHand, 0);
    const reserved = stockRows.reduce((sum, row) => sum + row.quantityReserved, 0);
    const lowStockVariants = new Set(
      stockRows
        .filter((row) => row.quantityOnHand - row.quantityReserved <= row.reorderLevel)
        .map((row) => row.variantId),
    ).size;
    return {
      period: query.period,
      from: start.toISOString(),
      to: now.toISOString(),
      orderCount: orders.length,
      deliveredCount: delivered.length,
      revenue: delivered.reduce((sum, order) => sum + Number(order.actualSaleAmount ?? 0), 0),
      unitsSold: delivered.reduce(
        (sum, order) => sum + order.items.reduce((count, item) => count + item.quantity, 0),
        0,
      ),
      stock: {
        onHand,
        reserved,
        available: onHand - reserved,
        lowStockVariants,
      },
      series,
      generatedAt: now.toISOString(),
    };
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
        providerRef: true,
        failureCode: true,
        createdAt: true,
      },
    });
  }

  @Post('admin/notifications')
  @Roles('ADMIN', 'SUPPORT')
  @Permissions('notifications:write')
  queueNotification(@Body() b: NotificationDto) {
    return this.notificationsService.enqueue(b);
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
