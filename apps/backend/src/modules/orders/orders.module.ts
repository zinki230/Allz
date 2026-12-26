import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { NotificationsModule } from '../notifications/notifications.module';
import { InvoiceService } from './invoice.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [OrdersService, InvoiceService, AccessTokenGuard, RolesGuard, PermissionsGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
