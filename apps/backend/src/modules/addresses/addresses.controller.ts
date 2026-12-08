import { Body, Controller, Get, Inject, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateAddressDto } from './dto/create-address.dto';

@ApiTags('addresses')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@Controller('addresses')
export class AddressesController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  list(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        label: true,
        recipientName: true,
        phone: true,
        city: true,
        neighborhood: true,
        street: true,
        instructions: true,
        isDefault: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  @Post()
  async create(@Body() body: CreateAddressDto, @Req() req: Request & { user: AuthenticatedUser }) {
    return this.prisma.$transaction(async (tx) => {
      const shouldBeDefault =
        body.isDefault ?? (await tx.address.count({ where: { userId: req.user.id } })) === 0;
      if (shouldBeDefault)
        await tx.address.updateMany({
          where: { userId: req.user.id, isDefault: true },
          data: { isDefault: false },
        });
      return tx.address.create({
        data: {
          userId: req.user.id,
          label: body.label.trim(),
          recipientName: body.recipientName.trim(),
          phone: body.phone.trim(),
          city: body.city.trim(),
          ...(body.neighborhood ? { neighborhood: body.neighborhood.trim() } : {}),
          ...(body.street ? { street: body.street.trim() } : {}),
          ...(body.instructions ? { instructions: body.instructions.trim() } : {}),
          isDefault: shouldBeDefault,
        },
        select: {
          id: true,
          label: true,
          recipientName: true,
          phone: true,
          city: true,
          neighborhood: true,
          street: true,
          instructions: true,
          isDefault: true,
          createdAt: true,
        },
      });
    });
  }
}
