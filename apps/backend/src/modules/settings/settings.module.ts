import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AboutController } from './controllers/about.controller';

@Module({
  imports: [AuthModule],
  controllers: [AboutController],
  providers: [RolesGuard],
})
export class SettingsModule {}
