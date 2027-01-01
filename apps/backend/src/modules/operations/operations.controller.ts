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
  IsBoolean,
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
import { randomUUID } from 'node:crypto';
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
  @IsInt() @Min(1) quantity!: number;
  @IsString() @MaxLength(300) reason!: string;
  @IsOptional() @IsIn(['RECEIPT', 'ISSUE']) type?: 'RECEIPT' | 'ISSUE';
  @IsOptional() @IsInt() @Min(0) reorderLevel?: number;
}
class TransferDto {
  @IsUUID() variantId!: string;
  @IsUUID() fromWarehouseId!: string;
  @IsUUID() toWarehouseId!: string;
  @IsInt() @Min(1) quantity!: number;
  @IsString() @MaxLength(300) reason!: string;
}
class WarehouseDto {
  @IsString() @MaxLength(60) code!: string;
  @IsString() @MaxLength(160) name!: string;
  @IsString() @MaxLength(120) city!: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
}
class WarehouseUpdateDto {
  @IsOptional() @IsString() @MaxLength(60) code?: string;
  @IsOptional() @IsString() @MaxLength(160) name?: string;
  @IsOptional() @IsString() @MaxLength(120) city?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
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
class YearlyRecapDto {
  @IsOptional() @IsInt() @Min(2000) year?: number;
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
  async listWarehouses() {
    await this.ensureDefaultWarehouses();
    return this.db.warehouse.findMany({
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        city: true,
        address: true,
        isActive: true,
      },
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

  @Patch('admin/warehouses/:id')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  async updateWarehouse(
    @Param('id') id: string,
    @Body() b: WarehouseUpdateDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const existing = await this.db.warehouse.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Entrepôt introuvable');
    const warehouse = await this.db.warehouse.update({
      where: { id },
      data: {
        ...(b.code !== undefined ? { code: b.code.trim() } : {}),
        ...(b.name !== undefined ? { name: b.name.trim() } : {}),
        ...(b.city !== undefined ? { city: b.city.trim() } : {}),
        ...(b.address !== undefined ? { address: b.address.trim() || null } : {}),
        ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      },
      select: { id: true, code: true, name: true, city: true, address: true, isActive: true },
    });
    await this.audit(req.user.id, 'warehouse.updated', 'warehouse', id, {
      code: warehouse.code,
      name: warehouse.name,
      city: warehouse.city,
    });
    return warehouse;
  }

  @Get('admin/inventory/overview')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:read')
  async inventoryOverview() {
    return this.stockOverview();
  }

  @Get('admin/inventory/movements')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:read')
  async inventoryMovements() {
    const movements = await this.db.stockMovement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        variant: { select: { sku: true, name: true } },
        warehouse: { select: { code: true, name: true } },
        actor: { select: { fullName: true } },
      },
    });
    const undos = await this.db.stockMovement.findMany({
      where: { referenceType: 'undo', referenceId: { not: null } },
      select: { referenceId: true },
    });
    const undoRefs = new Set(undos.map((item) => item.referenceId).filter(Boolean));
    return movements.map((movement) => ({
      ...movement,
      canUndo:
        movement.referenceType !== 'undo' &&
        !undoRefs.has(movement.referenceType === 'transfer' ? movement.referenceId : movement.id),
    }));
  }

  @Post('admin/inventory/adjust')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  async adjustStock(@Body() b: StockDto, @Req() req: Request & { user: AuthenticatedUser }) {
    if (!b.quantity) throw new BadRequestException('La quantité doit être supérieure à zéro');
    const kind = b.type ?? 'RECEIPT';
    const result = await this.db.$transaction(async (tx) => {
      const existing = await tx.inventoryStock.findUnique({
        where: { variantId_warehouseId: { variantId: b.variantId, warehouseId: b.warehouseId } },
      });
      if (kind === 'ISSUE') {
        if (!existing || existing.quantityOnHand - existing.quantityReserved < b.quantity)
          throw new BadRequestException('Stock disponible insuffisant pour cette sortie');
      }
      const stock = await tx.inventoryStock.upsert({
        where: { variantId_warehouseId: { variantId: b.variantId, warehouseId: b.warehouseId } },
        create: {
          variantId: b.variantId,
          warehouseId: b.warehouseId,
          quantityOnHand: kind === 'RECEIPT' ? b.quantity : 0,
          ...(b.reorderLevel !== undefined ? { reorderLevel: b.reorderLevel } : {}),
        },
        update: {
          quantityOnHand:
            kind === 'RECEIPT' ? { increment: b.quantity } : { decrement: b.quantity },
          ...(b.reorderLevel !== undefined ? { reorderLevel: b.reorderLevel } : {}),
        },
      });
      const movement = await tx.stockMovement.create({
        data: {
          stockId: stock.id,
          variantId: b.variantId,
          warehouseId: b.warehouseId,
          type: kind,
          quantity: b.quantity,
          reason: b.reason,
          actorId: req.user.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: kind === 'RECEIPT' ? 'inventory.received' : 'inventory.issued',
          entityType: 'stock',
          entityId: stock.id,
          metadata: { quantity: b.quantity, reason: b.reason },
        },
      });
      return { stock, movement };
    });
    await this.notifyLowStockForVariant(b.variantId);
    return result;
  }

  @Post('admin/inventory/transfer')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  async transferStock(@Body() b: TransferDto, @Req() req: Request & { user: AuthenticatedUser }) {
    if (b.fromWarehouseId === b.toWarehouseId)
      throw new BadRequestException('Choisissez deux entrepôts différents');
    const transferId = randomUUID();
    const result = await this.db.$transaction(async (tx) => {
      const [from, to] = await Promise.all([
        tx.warehouse.findUnique({ where: { id: b.fromWarehouseId } }),
        tx.warehouse.findUnique({ where: { id: b.toWarehouseId } }),
      ]);
      if (!from || !to) throw new NotFoundException('Entrepôt introuvable');
      const source = await tx.inventoryStock.findUnique({
        where: {
          variantId_warehouseId: { variantId: b.variantId, warehouseId: b.fromWarehouseId },
        },
      });
      if (!source || source.quantityOnHand - source.quantityReserved < b.quantity)
        throw new BadRequestException('Stock disponible insuffisant dans l’entrepôt de départ');
      await tx.inventoryStock.update({
        where: { id: source.id },
        data: { quantityOnHand: { decrement: b.quantity } },
      });
      const target = await tx.inventoryStock.upsert({
        where: {
          variantId_warehouseId: { variantId: b.variantId, warehouseId: b.toWarehouseId },
        },
        create: {
          variantId: b.variantId,
          warehouseId: b.toWarehouseId,
          quantityOnHand: b.quantity,
        },
        update: { quantityOnHand: { increment: b.quantity } },
      });
      const [outMovement, inMovement] = await Promise.all([
        tx.stockMovement.create({
          data: {
            stockId: source.id,
            variantId: b.variantId,
            warehouseId: b.fromWarehouseId,
            type: 'ISSUE',
            quantity: b.quantity,
            reason: `Transfert vers ${to.name}: ${b.reason}`,
            referenceType: 'transfer',
            referenceId: transferId,
            actorId: req.user.id,
          },
        }),
        tx.stockMovement.create({
          data: {
            stockId: target.id,
            variantId: b.variantId,
            warehouseId: b.toWarehouseId,
            type: 'RECEIPT',
            quantity: b.quantity,
            reason: `Transfert depuis ${from.name}: ${b.reason}`,
            referenceType: 'transfer',
            referenceId: transferId,
            actorId: req.user.id,
          },
        }),
      ]);
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: 'inventory.transferred',
          entityType: 'stock',
          entityId: target.id,
          metadata: {
            variantId: b.variantId,
            from: from.code,
            to: to.code,
            quantity: b.quantity,
            reason: b.reason,
          },
        },
      });
      return { transferId, outMovement, inMovement };
    });
    await this.notifyLowStockForVariant(b.variantId);
    return result;
  }

  @Post('admin/inventory/movements/:id/undo')
  @Roles('ADMIN', 'INVENTORY_MANAGER')
  @Permissions('inventory:write')
  async undoMovement(
    @Param('id') id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const variants = new Set<string>();
    const result = await this.db.$transaction(async (tx) => {
      const movement = await tx.stockMovement.findUnique({ where: { id } });
      if (!movement) throw new NotFoundException('Mouvement introuvable');
      if (movement.referenceType === 'undo')
        throw new ConflictException('Cette action a déjà été annulée');
      const targetRef =
        movement.referenceType === 'transfer' && movement.referenceId
          ? movement.referenceId
          : movement.id;
      const existingUndo = await tx.stockMovement.findFirst({
        where: { referenceType: 'undo', referenceId: targetRef },
      });
      if (existingUndo) throw new ConflictException('Cette action a déjà été annulée');
      const related =
        movement.referenceType === 'transfer' && movement.referenceId
          ? await tx.stockMovement.findMany({
              where: { referenceType: 'transfer', referenceId: movement.referenceId },
            })
          : [movement];
      for (const item of related) {
        let delta = 0;
        if (item.type === 'RECEIPT') delta = -item.quantity;
        else if (item.type === 'ISSUE' || item.type === 'SALE') delta = item.quantity;
        else if (item.type === 'ADJUSTMENT' || item.type === 'RETURN') delta = -item.quantity;
        if (!delta) throw new BadRequestException('Ce mouvement ne peut pas être annulé');
        const stock = await tx.inventoryStock.findUnique({ where: { id: item.stockId } });
        if (!stock) throw new NotFoundException('Stock introuvable');
        if (delta < 0 && stock.quantityOnHand + delta < stock.quantityReserved)
          throw new ConflictException('Stock insuffisant pour annuler cette action');
        await tx.inventoryStock.update({
          where: { id: stock.id },
          data: { quantityOnHand: { increment: delta } },
        });
        await tx.stockMovement.create({
          data: {
            stockId: item.stockId,
            variantId: item.variantId,
            warehouseId: item.warehouseId,
            type: 'ADJUSTMENT',
            quantity: delta,
            reason: `Annulation du mouvement ${item.id.slice(0, 8)}`,
            referenceType: 'undo',
            referenceId: targetRef,
            actorId: req.user.id,
          },
        });
        variants.add(item.variantId);
      }
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: 'inventory.movement.undone',
          entityType: 'stock',
          entityId: movement.stockId,
          metadata: { movementId: id, referenceId: targetRef },
        },
      });
      return { id, undone: true, referenceId: targetRef };
    });
    await Promise.all([...variants].map((variantId) => this.notifyLowStockForVariant(variantId)));
    return result;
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

  @Get('admin/reports/sales')
  @Roles('ADMIN', 'REPORTS_MANAGER')
  @Permissions('reports:read')
  async salesReport(@Query('from') from?: string, @Query('to') to?: string) {
    const start = from ? new Date(from) : undefined;
    const end = to
      ? new Date(to.length === 10 ? `${to}T23:59:59.999` : to)
      : undefined;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime())))
      throw new BadRequestException('Période invalide');
    const range = {
      ...(start ? { gte: start } : {}),
      ...(end ? { lte: end } : {}),
    };
    const invalidStatuses = new Set(['CANCELED', 'FAILED', 'RETURNED']);
    const orders = await this.db.order.findMany({
      where: { createdAt: range },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        orderNumber: true,
        channel: true,
        status: true,
        currency: true,
        subtotal: true,
        deliveryFee: true,
        total: true,
        actualSaleAmount: true,
        createdAt: true,
        items: {
          select: { productName: true, variantName: true, sku: true, quantity: true, lineTotal: true },
        },
        payments: { select: { provider: true, status: true, amount: true } },
        delivery: { select: { zone: { select: { name: true, city: true } } } },
      },
    });
    const validOrders = orders.filter((order) => !invalidStatuses.has(order.status));
    const deliveredOrders = orders.filter((order) => order.status === 'DELIVERED');
    const revenue = (list: typeof orders) =>
      list.reduce((total, order) => total + Number(order.total), 0);
    const byStatus = new Map<string, { status: string; count: number; total: number }>();
    const byChannel = new Map<string, { channel: string; count: number; total: number }>();
    const byDay = new Map<string, { date: string; count: number; revenue: number; units: number }>();
    const topProducts = new Map<
      string,
      { productName: string; quantity: number; revenue: number; orders: number }
    >();
    const topVariants = new Map<
      string,
      { sku: string; variantName: string; productName: string; quantity: number; revenue: number }
    >();
    const byPayment = new Map<string, { provider: string; status: string; count: number; amount: number }>();
    const byZone = new Map<string, { zone: string; city: string; count: number; revenue: number }>();
    for (const order of orders) {
      const status = byStatus.get(order.status) ?? { status: order.status, count: 0, total: 0 };
      status.count += 1;
      status.total += Number(order.total);
      byStatus.set(order.status, status);
      const channel = byChannel.get(order.channel) ?? {
        channel: order.channel,
        count: 0,
        total: 0,
      };
      channel.count += 1;
      channel.total += Number(order.total);
      byChannel.set(order.channel, channel);
      const dayKey = order.createdAt.toISOString().slice(0, 10);
      const day = byDay.get(dayKey) ?? { date: dayKey, count: 0, revenue: 0, units: 0 };
      day.count += 1;
      day.revenue += Number(order.total);
      if (!invalidStatuses.has(order.status)) {
        day.units += order.items.reduce((sum, item) => sum + item.quantity, 0);
      }
      byDay.set(dayKey, day);
      for (const payment of order.payments) {
        const key = `${payment.provider}|${payment.status}`;
        const row = byPayment.get(key) ?? {
          provider: payment.provider,
          status: payment.status,
          count: 0,
          amount: 0,
        };
        row.count += 1;
        row.amount += Number(payment.amount);
        byPayment.set(key, row);
      }
      if (order.delivery?.zone) {
        const zoneName = order.delivery.zone.name;
        const row = byZone.get(zoneName) ?? {
          zone: zoneName,
          city: order.delivery.zone.city,
          count: 0,
          revenue: 0,
        };
        row.count += 1;
        row.revenue += Number(order.total);
        byZone.set(zoneName, row);
      }
      if (invalidStatuses.has(order.status)) continue;
      for (const item of order.items) {
        const product = topProducts.get(item.productName) ?? {
          productName: item.productName,
          quantity: 0,
          revenue: 0,
          orders: 0,
        };
        product.quantity += item.quantity;
        product.revenue += Number(item.lineTotal);
        product.orders += 1;
        topProducts.set(item.productName, product);
        const variantKey = `${item.sku}|${item.variantName}`;
        const variant = topVariants.get(variantKey) ?? {
          sku: item.sku,
          variantName: item.variantName,
          productName: item.productName,
          quantity: 0,
          revenue: 0,
        };
        variant.quantity += item.quantity;
        variant.revenue += Number(item.lineTotal);
        topVariants.set(variantKey, variant);
      }
    }
    const stock = await this.stockOverview();
    return {
      company: 'ALLZ',
      generatedAt: new Date().toISOString(),
      period: { from: from ?? null, to: to ?? null },
      orders: {
        total: orders.length,
        valid: validOrders.length,
        delivered: deliveredOrders.length,
        canceled: orders.length - validOrders.length,
        revenueValid: revenue(validOrders),
        revenueDelivered: revenue(deliveredOrders),
        revenueAll: revenue(orders),
        averageBasket: validOrders.length ? revenue(validOrders) / validOrders.length : 0,
        unitsSold: validOrders.reduce(
          (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
          0,
        ),
      },
      byStatus: [...byStatus.values()].sort((a, b) => b.count - a.count),
      byChannel: [...byChannel.values()].sort((a, b) => b.total - a.total),
      byDay: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
      topProducts: [...topProducts.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 15),
      topVariants: [...topVariants.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 15),
      byPayment: [...byPayment.values()].sort((a, b) => b.amount - a.amount),
      byZone: [...byZone.values()].sort((a, b) => b.revenue - a.revenue),
      stock: {
        totalRemaining: stock.items.reduce((sum, item) => sum + item.remaining, 0),
        stockValue: stock.items.reduce((sum, item) => sum + item.remaining * item.price, 0),
        outOfStock: stock.items.filter((item) => item.outOfStock).length,
        lowStock: stock.items.filter((item) => item.lowStock).length,
        alerts: stock.alerts.slice(0, 10),
      },
    };
  }

  @Post('admin/reports/yearly-recap')
  @Roles('ADMIN', 'REPORTS_MANAGER')
  @Permissions('reports:read')
  async sendYearlyRecap(
    @Body() body: YearlyRecapDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const year = body?.year ?? new Date().getFullYear();
    if (year > 2100) throw new BadRequestException('Année invalide');
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));
    const orders = await this.db.order.findMany({
      where: {
        createdAt: { gte: from, lt: to },
        status: { notIn: ['CANCELED', 'FAILED', 'RETURNED'] },
      },
      select: {
        total: true,
        guestEmail: true,
        guestName: true,
        customer: { select: { id: true, email: true, fullName: true } },
        items: { select: { productName: true, quantity: true } },
      },
    });
    type Recap = {
      userId?: string;
      email: string;
      name: string;
      orders: number;
      total: number;
      products: Map<string, number>;
    };
    const recipients = new Map<string, Recap>();
    for (const order of orders) {
      const email = (order.customer?.email ?? order.guestEmail ?? '').trim().toLowerCase();
      if (!email) continue;
      const entry = recipients.get(email) ?? {
        ...(order.customer?.id ? { userId: order.customer.id } : {}),
        email,
        name: order.customer?.fullName ?? order.guestName ?? '',
        orders: 0,
        total: 0,
        products: new Map<string, number>(),
      };
      entry.orders += 1;
      entry.total += Number(order.total);
      for (const item of order.items) {
        entry.products.set(
          item.productName,
          (entry.products.get(item.productName) ?? 0) + item.quantity,
        );
      }
      recipients.set(email, entry);
    }
    let queued = 0;
    const failed: string[] = [];
    for (const entry of recipients.values()) {
      const top =
        [...entry.products.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const greeting = entry.name ? `Bonjour ${entry.name},` : 'Bonjour,';
      const text = [
        greeting,
        '',
        `Voici votre récapitulatif Allz pour l’année ${year} :`,
        `- Commandes : ${entry.orders}`,
        `- Total dépensé : ${entry.total.toLocaleString('fr-FR')} FCFA`,
        top ? `- Article préféré : ${top}` : null,
        '',
        'Merci de votre confiance.',
        'L’équipe Allz',
      ]
        .filter((line): line is string => line !== null)
        .join('\n');
      try {
        await this.notificationsService.enqueue({
          ...(entry.userId ? { userId: entry.userId } : {}),
          channel: 'EMAIL',
          template: 'yearly-recap',
          payload: {
            to: entry.email,
            subject: `Votre récapitulatif Allz ${year}`,
            text,
          },
        });
        queued += 1;
      } catch {
        failed.push(entry.email);
      }
    }
    await this.audit(req.user.id, 'reports.yearly-recap.sent', 'report', String(year), {
      year,
      customers: recipients.size,
      queued,
      failed: failed.length,
    });
    return { year, customers: recipients.size, queued, failed };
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

  private async ensureDefaultWarehouses() {
    const all = await this.db.warehouse.findMany({ orderBy: { createdAt: 'asc' } });
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const hasCode = (code: string) => all.some((warehouse) => warehouse.code === code);
    const yaounde =
      all.find((warehouse) => warehouse.code === 'YAOUNDE') ??
      all.find((warehouse) => normalize(warehouse.city).includes('yaound'));
    if (!yaounde) {
      await this.db.warehouse.create({
        data: { code: 'YAOUNDE', name: 'Entrepôt Yaoundé', city: 'Yaoundé' },
      });
    } else if (yaounde.code !== 'YAOUNDE' && !hasCode('YAOUNDE')) {
      await this.db.warehouse.update({
        where: { id: yaounde.id },
        data: { code: 'YAOUNDE' },
      });
    }
    const douala =
      all.find((warehouse) => warehouse.code === 'DOUALA') ??
      all.find(
        (warehouse) =>
          normalize(warehouse.city).includes('douala') ||
          normalize(warehouse.name).includes('douala'),
      );
    if (!douala) {
      await this.db.warehouse.create({
        data: { code: 'DOUALA', name: 'Entrepôt Douala', city: 'Douala' },
      });
    } else if (douala.code !== 'DOUALA' && !hasCode('DOUALA')) {
      await this.db.warehouse.update({
        where: { id: douala.id },
        data: {
          code: 'DOUALA',
          name: 'Entrepôt Douala',
          ...(!douala.city ? { city: 'Douala' } : {}),
        },
      });
    }
  }

  private async stockOverview() {
    await this.ensureDefaultWarehouses();
    const [variants, warehouses, soldRows] = await Promise.all([
      this.db.productVariant.findMany({
        where: { isActive: true, product: { status: { in: ['ACTIVE', 'DRAFT'] } } },
        orderBy: [{ product: { name: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          sku: true,
          name: true,
          product: { select: { id: true, name: true, price: true, status: true } },
          stocks: {
            select: {
              id: true,
              warehouseId: true,
              quantityOnHand: true,
              quantityReserved: true,
              reorderLevel: true,
              warehouse: { select: { id: true, code: true, name: true, city: true } },
            },
          },
        },
      }),
      this.db.warehouse.findMany({
        where: { isActive: true },
        orderBy: [{ city: 'asc' }, { name: 'asc' }],
        select: { id: true, code: true, name: true, city: true, address: true, isActive: true },
      }),
      this.db.orderItem.groupBy({
        by: ['variantId'],
        where: { order: { status: { notIn: ['CANCELED', 'FAILED', 'RETURNED'] } } },
        _sum: { quantity: true },
      }),
    ]);
    const soldMap = new Map(soldRows.map((row) => [row.variantId, row._sum.quantity ?? 0]));
    const items = variants.map((variant) => {
      const totalOnHand = variant.stocks.reduce((sum, stock) => sum + stock.quantityOnHand, 0);
      const reserved = variant.stocks.reduce((sum, stock) => sum + stock.quantityReserved, 0);
      const sold = soldMap.get(variant.id) ?? 0;
      const remaining = Math.max(0, totalOnHand - sold);
      const threshold = Math.max(
        5,
        ...variant.stocks.map((stock) => stock.reorderLevel),
      );
      return {
        variantId: variant.id,
        sku: variant.sku,
        variantName: variant.name,
        productId: variant.product.id,
        productName: variant.product.name,
        productStatus: variant.product.status,
        price: Number(variant.product.price),
        totalOnHand,
        sold,
        reserved,
        remaining,
        threshold,
        lowStock: remaining <= threshold,
        outOfStock: remaining <= 0,
        warehouses: variant.stocks.map((stock) => ({
          warehouseId: stock.warehouseId,
          code: stock.warehouse.code,
          name: stock.warehouse.name,
          city: stock.warehouse.city,
          onHand: stock.quantityOnHand,
          reserved: stock.quantityReserved,
          reorderLevel: stock.reorderLevel,
          available: Math.max(0, stock.quantityOnHand - stock.quantityReserved),
        })),
      };
    });
    return {
      warehouses,
      items,
      alerts: items.filter((item) => item.lowStock),
      generatedAt: new Date().toISOString(),
    };
  }

  private async notifyLowStockForVariant(variantId: string) {
    const [stockAggregate, soldAggregate, variant] = await Promise.all([
      this.db.inventoryStock.aggregate({
        where: { variantId },
        _sum: { quantityOnHand: true },
        _max: { reorderLevel: true },
      }),
      this.db.orderItem.aggregate({
        where: {
          variantId,
          order: { status: { notIn: ['CANCELED', 'FAILED', 'RETURNED'] } },
        },
        _sum: { quantity: true },
      }),
      this.db.productVariant.findUnique({
        where: { id: variantId },
        select: { sku: true, name: true, product: { select: { name: true } } },
      }),
    ]);
    if (!variant) return;
    const totalOnHand = stockAggregate._sum.quantityOnHand ?? 0;
    const sold = soldAggregate._sum.quantity ?? 0;
    const remaining = Math.max(0, totalOnHand - sold);
    const threshold = Math.max(5, stockAggregate._max.reorderLevel ?? 0);
    if (remaining > threshold) return;
    const recent = await this.db.notification.findFirst({
      where: {
        template: 'stock-out',
        createdAt: { gte: new Date(Date.now() - 12 * 60 * 60 * 1000) },
        payload: { path: ['variantId'], equals: variantId },
      },
      select: { id: true },
    });
    if (recent) return;
    const admins = await this.db.user.findMany({
      where: { status: 'ACTIVE', roles: { some: { role: { code: 'ADMIN' } } } },
      select: { id: true },
    });
    if (!admins.length) return;
    const type = remaining <= 0 ? 'RUPTURE DE STOCK' : 'STOCK BAS';
    const message = `${type}: ${variant.product.name} — ${variant.name} (${variant.sku}) : ${remaining} restant(s). Seuil d'alerte : ${threshold}.`;
    await this.db.notification.createMany({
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
