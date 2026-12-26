import {
  Body,
  Controller,
  Get,
  Inject,
  Patch,
  Param,
  Post,
  Query,
  UseGuards,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../../database/prisma.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { Roles } from '../auth/guards/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Permissions } from '../auth/guards/permissions.decorator';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateCategoryDto } from './dto/create-category.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateProductDto } from './dto/create-product.dto';

class CatalogQueryDto {
  @IsOptional() @IsString() @MaxLength(120) search?: string;
}

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get('categories') categories() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, description: true, parentId: true },
    });
  }

  @Post('categories')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  createCategory(@Body() body: CreateCategoryDto) {
    return this.prisma.category.create({
      data: {
        name: body.name.trim(),
        slug: body.slug.trim().toLowerCase(),
        ...(body.description ? { description: body.description.trim() } : {}),
        ...(body.parentId ? { parentId: body.parentId } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        parentId: true,
        sortOrder: true,
        createdAt: true,
      },
    });
  }

  @Get('products')
  @ApiQuery({ name: 'search', required: false })
  products(@Query() query: CatalogQueryDto) {
    return this.prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { description: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
      take: 50,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        price: true,
        currency: true,
        isFeatured: true,
        images: { orderBy: { sortOrder: 'asc' }, select: { url: true, altText: true } },
        categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
        variants: {
          where: { isActive: true },
          select: { id: true, sku: true, name: true, attributes: true, priceOverride: true },
        },
      },
    });
  }

  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:read')
  @Get('admin/products')
  adminProducts() {
    return this.prisma.product.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      take: 200,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        status: true,
        price: true,
        currency: true,
        isFeatured: true,
        createdAt: true,
        updatedAt: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          select: { url: true, altText: true },
        },
        categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
        variants: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            sku: true,
            name: true,
            isActive: true,
            stocks: { select: { quantityOnHand: true, quantityReserved: true } },
          },
        },
      },
    });
  }

  @Get('products/:slug') product(@Param('slug') slug: string) {
    return this.prisma.product.findFirst({
      where: { slug, status: 'ACTIVE' },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        price: true,
        currency: true,
        images: { orderBy: { sortOrder: 'asc' }, select: { url: true, altText: true } },
        categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
        variants: {
          where: { isActive: true },
          select: { id: true, sku: true, name: true, attributes: true, priceOverride: true },
        },
      },
    });
  }

  @Post('products')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  createProduct(@Body() body: CreateProductDto) {
    return this.prisma.product.create({
      data: {
        slug: body.slug.trim().toLowerCase(),
        name: body.name.trim(),
        price: body.price,
        status: 'DRAFT',
        ...(body.description ? { description: body.description.trim() } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.categoryIds?.length
          ? { categories: { create: body.categoryIds.map((categoryId) => ({ categoryId })) } }
          : {}),
        variants: {
          create: body.variants.map((variant) => ({
            sku: variant.sku.trim(),
            name: variant.name.trim(),
            ...(variant.attributes ? { attributes: variant.attributes as object } : {}),
            ...(variant.priceOverride !== undefined
              ? { priceOverride: variant.priceOverride }
              : {}),
          })),
        },
        ...(body.images?.length
          ? {
              images: {
                create: body.images.map((image, index) => ({
                  url: image.url.trim(),
                  ...(image.altText ? { altText: image.altText.trim() } : {}),
                  sortOrder: index,
                  isPrimary: index === 0,
                })),
              },
            }
          : {}),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        status: true,
        price: true,
        currency: true,
        variants: { select: { id: true, sku: true, name: true } },
        categories: { select: { category: { select: { id: true, slug: true, name: true } } } },
      },
    });
  }

  @Patch('products/:id/publish')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  async publishProduct(@Param('id') id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        variants: { where: { isActive: true }, select: { id: true } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.status !== 'DRAFT' || product.variants.length === 0)
      throw new ConflictException('A draft product with at least one active variant is required');
    return this.prisma.product.update({
      where: { id },
      data: { status: 'ACTIVE', publishedAt: new Date() },
      select: { id: true, slug: true, name: true, status: true, publishedAt: true },
    });
  }
}
