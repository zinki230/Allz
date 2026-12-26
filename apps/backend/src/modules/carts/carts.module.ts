import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CartsController } from './carts.controller';
import { CartsService } from './carts.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';

@Module({
  imports: [AuthModule],
  controllers: [CartsController],
  providers: [CartsService, AccessTokenGuard],
})
export class CartsModule {}
