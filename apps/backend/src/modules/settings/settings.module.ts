import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AboutController } from './controllers/about.controller';
import { BrandsController } from './controllers/brands.controller';

@Module({
  imports: [AuthModule],
  controllers: [AboutController, BrandsController],
  providers: [RolesGuard],
})
export class SettingsModule {}
