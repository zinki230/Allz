import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateMobileOrderDto, CreateWebOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ConfirmOrderDto } from './dto/confirm-order.dto';
import { Roles } from '../auth/guards/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Permissions } from '../auth/guards/permissions.decorator';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateWebCheckoutDto } from './dto/create-web-checkout.dto';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { MarkWhatsAppDeliveredDto } from './dto/mark-whatsapp-delivered.dto';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Get('mine')
  listMine(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.orders.listForCustomer(req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'ORDER_MANAGER')
  @Permissions('orders:read')
  @Get('admin')
  listForOperations(@Query('status') status?: string) {
    return this.orders.listForOperations(status);
  }

  @Post('web-whatsapp') createWebOrder(@Body() body: CreateWebOrderDto) {
    return this.orders.createWebWhatsApp(body);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Post('web')
  createAuthenticatedWebOrder(
    @Body() body: CreateWebCheckoutDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.orders.createAuthenticatedWebOrder(req.user.id, body);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard)
  @Post('mobile')
  createMobileOrder(
    @Body() body: CreateMobileOrderDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.orders.createMobile(req.user.id, body);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'ORDER_MANAGER')
  @Permissions('orders:confirm')
  @Post(':id/confirm-web')
  confirmWebOrder(
    @Param('id') id: string,
    @Body() body: ConfirmOrderDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.orders.confirmWebOrder(id, req.user.id, body.note);
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'ORDER_MANAGER')
  @Permissions('orders:confirm')
  @Patch('admin/:id/whatsapp-delivered')
  markWhatsAppDelivered(
    @Param('id') id: string,
    @Body() body: MarkWhatsAppDeliveredDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.orders.markWhatsAppDelivered(id, req.user.id, body.actualSaleAmount);
  }
}
