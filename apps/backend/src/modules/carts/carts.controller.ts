import { Body, Controller, Delete, Get, Inject, Param, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CartsService } from './carts.service';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { SetCartItemDto } from './dto/set-cart-item.dto';

@ApiTags('carts')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@Controller('cart')
export class CartsController {
  constructor(@Inject(CartsService) private readonly carts: CartsService) {}

  @Get()
  get(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.carts.get(req.user.id);
  }

  @Put('items/:variantId')
  setItem(
    @Param('variantId') variantId: string,
    @Body() body: SetCartItemDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.carts.setItem(req.user.id, variantId, body.quantity);
  }

  @Delete('items/:variantId')
  removeItem(
    @Param('variantId') variantId: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.carts.removeItem(req.user.id, variantId);
  }
}
