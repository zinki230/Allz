import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { OperationsController } from './operations.controller';

@Module({ imports: [AuthModule], controllers: [OperationsController], providers: [PermissionsGuard, RolesGuard] })
export class OperationsModule {}
