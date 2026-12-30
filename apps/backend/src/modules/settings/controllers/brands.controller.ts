import { Body, Controller, Get, Inject, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { AccessTokenGuard } from '../../auth/guards/access-token.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { BrandsDto } from '../dto/brands.dto';

@ApiTags('content')
@Controller()
export class BrandsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async readList(key: string): Promise<string[]> {
    const setting = await this.prisma.setting.findUnique({ where: { key } });
    const value = setting?.value as unknown[] | { items?: unknown } | null;
    const list = Array.isArray(value)
      ? value
      : Array.isArray((value as { items?: unknown } | null)?.items)
        ? ((value as { items: unknown[] }).items ?? [])
        : [];
    return list.filter((item): item is string => typeof item === 'string');
  }

  private async writeList(
    key: string,
    rawList: string[],
    userId: string | null,
    description: string,
  ): Promise<string[]> {
    const items = [...new Set(rawList.map((item) => item.trim()).filter(Boolean))];
    const value = { items } as unknown as Prisma.InputJsonValue;
    await this.prisma.setting.upsert({
      where: { key },
      update: { value, updatedById: userId, description },
      create: { key, value, updatedById: userId, description },
    });
    return items;
  }

  @Get('content/brands')
  async getBrands() {
    return { brands: await this.readList('shop.brands') };
  }

  @Put('admin/content/brands')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN')
  async saveBrands(
    @Body() body: BrandsDto,
    @Req() request: Request & { user?: AuthenticatedUser },
  ) {
    const brands = await this.writeList(
      'shop.brands',
      body.brands,
      request.user?.id ?? null,
      'Marques disponibles dans la boutique',
    );
    return { brands };
  }

  @Get('content/collections')
  async getCollections() {
    return { collections: await this.readList('shop.collections') };
  }

  @Put('admin/content/collections')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN')
  async saveCollections(
    @Body() body: BrandsDto,
    @Req() request: Request & { user?: AuthenticatedUser },
  ) {
    const collections = await this.writeList(
      'shop.collections',
      body.brands,
      request.user?.id ?? null,
      'Collections disponibles dans la boutique',
    );
    return { collections };
  }
}
