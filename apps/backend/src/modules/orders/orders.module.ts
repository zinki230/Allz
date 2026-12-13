import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

@Module({
  imports: [AuthModule],
  controllers: [OrdersController],
  providers: [OrdersService, AccessTokenGuard, RolesGuard, PermissionsGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
