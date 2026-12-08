import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

@Module({
  imports: [AuthModule],
  controllers: [CatalogController],
  providers: [RolesGuard, PermissionsGuard],
})
export class CatalogModule {}
