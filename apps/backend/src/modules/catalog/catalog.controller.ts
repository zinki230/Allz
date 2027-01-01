import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Patch,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  NotFoundException,
  ConflictException,
  Delete,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { mkdirSync } from 'node:fs';
import { unlink, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { encodeProductImage } from './product-image-codec';
import { translateToEnglish } from './translate';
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
// Runtime DTO metadata is required by Nest's ValidationPipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateProductDto } from './dto/update-product.dto';

const uploadDirectory = resolve(process.env.UPLOAD_DIR ?? resolve(process.cwd(), 'uploads'));
mkdirSync(uploadDirectory, { recursive: true });
const allowedImageTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heif',
};
const allowedVideoTypes: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-matroska': 'mkv',
};
const execFileAsync = promisify(execFile);

class CatalogQueryDto {
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) offset?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          minItems: 1,
          maxItems: 8,
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      required: ['urls'],
      properties: { urls: { type: 'array', items: { type: 'string', format: 'uri-reference' } } },
    },
  })
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  @Post('admin/products/images')
  @UseInterceptors(
    FilesInterceptor('files', 8, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 8 },
      fileFilter: (_request, file, callback) => {
        if (!allowedImageTypes[file.mimetype]) {
          callback(new BadRequestException('Use a JPEG, PNG, WebP or AVIF image.'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  async uploadProductImages(@UploadedFiles() files?: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('At least one product image is required');
    const saved: string[] = [];
    try {
      for (const file of files) {
        let output: Buffer;
        try {
          output = await encodeProductImage(file.buffer);
        } catch {
          throw new BadRequestException('Invalid or unsupported product image.');
        }
        const filename = `${randomUUID()}.webp`;
        await writeFile(resolve(uploadDirectory, filename), output, { flag: 'wx' });
        saved.push(filename);
      }
      return { urls: saved.map((filename) => `/uploads/${filename}`) };
    } catch (error) {
      await Promise.allSettled(saved.map((filename) => unlink(resolve(uploadDirectory, filename))));
      throw error;
    }
  }

  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      required: ['url'],
      properties: { url: { type: 'string', format: 'uri-reference' } },
    },
  })
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  @Post('admin/products/videos')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 60 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!allowedVideoTypes[file.mimetype]) {
          callback(new BadRequestException('Use an MP4, WebM or MOV video.'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  async uploadProductVideo(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('A video file is required');
    const input = resolve(uploadDirectory, `video-input-${randomUUID()}`);
    const filename = `${randomUUID()}.mp4`;
    const output = resolve(uploadDirectory, filename);
    await writeFile(input, file.buffer);
    try {
      // Convertit en MP4 H.264/AAC (lisible par tous les navigateurs et la PWA).
      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-i',
          input,
          '-movflags',
          '+faststart',
          '-vf',
          "scale='min(1280,iw)':-2",
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '26',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          output,
        ],
        { timeout: 120_000 },
      );
    } catch {
      await Promise.allSettled([unlink(input), unlink(output)]);
      throw new BadRequestException('Invalid or unsupported video.');
    }
    await unlink(input).catch(() => undefined);
    return { url: `/uploads/${filename}` };
  }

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
  @ApiQuery({
    name: 'offset',
    required: false,
    type: Number,
    description: 'Number of products to skip.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Page size, from 1 to 100.',
  })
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
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }, { id: 'asc' }],
      skip: query.offset ?? 0,
      take: query.limit ?? 50,
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        description: true,
        descriptionEn: true,
        videoUrl: true,
        price: true,
        currency: true,
        isFeatured: true,
        tier: true,
        images: {
          orderBy: { sortOrder: 'asc' },
          select: { url: true, altText: true, colorName: true, colorHex: true },
        },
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
        brand: true,
        description: true,
        descriptionEn: true,
        videoUrl: true,
        status: true,
        price: true,
        currency: true,
        isFeatured: true,
        tier: true,
        createdAt: true,
        updatedAt: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          select: { url: true, altText: true, colorName: true, colorHex: true },
        },
        categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
        variants: {
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            sku: true,
            name: true,
            attributes: true,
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
        brand: true,
        description: true,
        descriptionEn: true,
        videoUrl: true,
        price: true,
        currency: true,
        tier: true,
        images: {
          orderBy: { sortOrder: 'asc' },
          select: { url: true, altText: true, colorName: true, colorHex: true },
        },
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
  async createProduct(
    @Body() body: CreateProductDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    const description = body.description?.trim();
    const descriptionEn =
      body.descriptionEn?.trim() || (description ? await translateToEnglish(description) : null);
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          slug: body.slug.trim().toLowerCase(),
          name: body.name.trim(),
          ...(body.brand?.trim() ? { brand: body.brand.trim() } : {}),
          price: body.price,
          tier: body.tier,
          status: 'DRAFT',
          ...(description ? { description } : {}),
          ...(descriptionEn ? { descriptionEn } : {}),
          ...(body.videoUrl?.trim() ? { videoUrl: body.videoUrl.trim() } : {}),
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
                    ...(image.colorName ? { colorName: image.colorName.trim() } : {}),
                    ...(image.colorHex ? { colorHex: image.colorHex.toUpperCase() } : {}),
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
          tier: true,
          variants: { select: { id: true, sku: true, name: true } },
          categories: { select: { category: { select: { id: true, slug: true, name: true } } } },
        },
      });
      const stockBySku = new Map(
        body.variants.map((variant) => [variant.sku.trim(), variant.initialStock ?? 0]),
      );
      const stockedVariants = product.variants.filter(
        (variant) => (stockBySku.get(variant.sku) ?? 0) > 0,
      );
      if (stockedVariants.length) {
        const warehouse = body.warehouseId
          ? await tx.warehouse.findFirst({
              where: { id: body.warehouseId, isActive: true },
            })
          : await tx.warehouse.findFirst({
              where: { isActive: true },
              orderBy: { city: 'asc' },
            });
        if (body.warehouseId && !warehouse)
          throw new BadRequestException('Selected warehouse is unavailable.');
        if (warehouse)
          for (const variant of stockedVariants) {
          const quantity = stockBySku.get(variant.sku)!;
          const stock = await tx.inventoryStock.create({
            data: { variantId: variant.id, warehouseId: warehouse.id, quantityOnHand: quantity },
          });
          await tx.stockMovement.create({
            data: {
              stockId: stock.id,
              variantId: variant.id,
              warehouseId: warehouse.id,
              type: 'RECEIPT',
              quantity,
              reason: `Stock initial à la création de ${product.name}`,
              actorId: req.user.id,
            },
          });
        }
      }
      return product;
    });
  }

  @Patch('products/:id')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  async updateProduct(
    @Param('id') id: string,
    @Body() body: UpdateProductDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        variants: {
          select: {
            id: true,
            sku: true,
            name: true,
            attributes: true,
            priceOverride: true,
            isActive: true,
            orderItems: { select: { id: true }, take: 1 },
            reservations: { select: { id: true }, take: 1 },
            stockMovements: { select: { id: true }, take: 1 },
          },
        },
      },
    });
    if (!existing) throw new NotFoundException('Product not found');
    let descriptionEn: string | null | undefined;
    if (body.descriptionEn !== undefined) descriptionEn = body.descriptionEn.trim() || null;
    else if (body.description !== undefined)
      descriptionEn = await translateToEnglish(body.description.trim());
    return this.prisma.$transaction(async (tx) => {
      if (body.variants !== undefined) {
        const proposed = body.variants.map((variant) => ({
          sku: variant.sku.trim(),
          name: variant.name.trim(),
          ...(variant.attributes ? { attributes: variant.attributes as object } : {}),
          ...(variant.priceOverride !== undefined
            ? { priceOverride: variant.priceOverride }
            : {}),
        }));
        const proposedSkus = new Set(proposed.map((variant) => variant.sku));
        const existingBySku = new Map(existing.variants.map((variant) => [variant.sku, variant]));
        for (const variant of existing.variants) {
          if (proposedSkus.has(variant.sku)) continue;
          const hasHistory =
            variant.orderItems.length ||
            variant.reservations.length ||
            variant.stockMovements.length;
          await tx.cartItem.deleteMany({ where: { variantId: variant.id } });
          if (hasHistory) {
            await tx.productVariant.update({
              where: { id: variant.id },
              data: { isActive: false },
            });
          } else {
            await tx.inventoryStock.deleteMany({ where: { variantId: variant.id } });
            await tx.productVariant.delete({ where: { id: variant.id } });
          }
        }
        for (const variant of proposed) {
          const existingVariant = existingBySku.get(variant.sku);
          if (existingVariant) {
            await tx.productVariant.update({
              where: { id: existingVariant.id },
              data: {
                name: variant.name,
                ...(variant.attributes !== undefined
                  ? { attributes: variant.attributes as object }
                  : {}),
                ...(variant.priceOverride !== undefined
                  ? { priceOverride: variant.priceOverride }
                  : {}),
                isActive: true,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                sku: variant.sku,
                name: variant.name,
                ...(variant.attributes ? { attributes: variant.attributes as object } : {}),
                ...(variant.priceOverride !== undefined
                  ? { priceOverride: variant.priceOverride }
                  : {}),
              },
            });
          }
        }
        const synced = await tx.productVariant.findMany({
          where: { productId: id, isActive: true },
          select: { id: true, sku: true },
        });
        const variantIdBySku = new Map(synced.map((variant) => [variant.sku, variant.id]));
        for (const variant of body.variants) {
          if (variant.initialStock === undefined) continue;
          const variantId = variantIdBySku.get(variant.sku.trim());
          if (!variantId) continue;
          const stocks = await tx.inventoryStock.findMany({
            where: { variantId },
            orderBy: { quantityOnHand: 'desc' },
          });
          const current = stocks.reduce((sum, stock) => sum + stock.quantityOnHand, 0);
          const delta = variant.initialStock - current;
          if (delta === 0) continue;
          const reason = 'Stock ajusté à la modification du produit';
          if (delta > 0) {
            let warehouse;
            if (body.warehouseId) {
              warehouse = await tx.warehouse.findFirst({
                where: { id: body.warehouseId, isActive: true },
              });
            } else {
              const primaryStock = stocks[0];
              warehouse = primaryStock
                ? await tx.warehouse.findUnique({ where: { id: primaryStock.warehouseId } })
                : await tx.warehouse.findFirst({
                    where: { isActive: true },
                    orderBy: { city: 'asc' },
                  });
            }
            if (body.warehouseId && !warehouse)
              throw new BadRequestException('Selected warehouse is unavailable.');
            if (!warehouse) continue;
            const stock = await tx.inventoryStock.upsert({
              where: { variantId_warehouseId: { variantId, warehouseId: warehouse.id } },
              create: {
                variantId,
                warehouseId: warehouse.id,
                quantityOnHand: delta,
              },
              update: { quantityOnHand: { increment: delta } },
            });
            await tx.stockMovement.create({
              data: {
                stockId: stock.id,
                variantId,
                warehouseId: warehouse.id,
                type: 'RECEIPT',
                quantity: delta,
                reason,
                actorId: req.user.id,
              },
            });
          } else {
            let remaining = -delta;
            for (const stock of stocks) {
              if (remaining <= 0) break;
              const available = stock.quantityOnHand - stock.quantityReserved;
              if (available <= 0) continue;
              const take = Math.min(available, remaining);
              await tx.inventoryStock.update({
                where: { id: stock.id },
                data: { quantityOnHand: { decrement: take } },
              });
              await tx.stockMovement.create({
                data: {
                  stockId: stock.id,
                  variantId,
                  warehouseId: stock.warehouseId,
                  type: 'ISSUE',
                  quantity: take,
                  reason,
                  actorId: req.user.id,
                },
              });
              remaining -= take;
            }
            if (remaining > 0)
              throw new BadRequestException(
                'Quantité insuffisante pour cette réduction : des unités sont réservées ou vendues.',
              );
          }
        }
      }
      return tx.product.update({
        where: { id },
        data: {
          ...(body.slug !== undefined ? { slug: body.slug.trim().toLowerCase() } : {}),
          ...(body.name !== undefined ? { name: body.name.trim() } : {}),
          ...(body.brand !== undefined ? { brand: body.brand.trim() || null } : {}),
          ...(body.description !== undefined ? { description: body.description.trim() } : {}),
          ...(descriptionEn !== undefined ? { descriptionEn } : {}),
          ...(body.videoUrl !== undefined ? { videoUrl: body.videoUrl.trim() || null } : {}),
          ...(body.price !== undefined ? { price: body.price } : {}),
          ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
          ...(body.tier !== undefined ? { tier: body.tier } : {}),
          ...(body.categoryIds !== undefined
            ? {
                categories: {
                  deleteMany: {},
                  ...(body.categoryIds.length
                    ? { create: body.categoryIds.map((categoryId) => ({ categoryId })) }
                    : {}),
                },
              }
            : {}),
          ...(body.images !== undefined
            ? {
                images: {
                  deleteMany: {},
                  ...(body.images.length
                    ? {
                        create: body.images.map((image, index) => ({
                          url: image.url.trim(),
                          ...(image.altText ? { altText: image.altText.trim() } : {}),
                          ...(image.colorName ? { colorName: image.colorName.trim() } : {}),
                          ...(image.colorHex ? { colorHex: image.colorHex.toUpperCase() } : {}),
                          sortOrder: index,
                          isPrimary: index === 0,
                        })),
                      }
                    : {}),
                },
              }
            : {}),
        },
        select: { id: true, slug: true, name: true, status: true, price: true, currency: true },
      });
    });
  }

  @Delete('admin/products')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN')
  @Permissions('catalog:write')
  async clearProducts() {
    return this.prisma.$transaction(async (tx) => {
      const cartItems = await tx.cartItem.deleteMany({});
      const reservations = await tx.inventoryReservation.deleteMany({});
      const stockMovements = await tx.stockMovement.deleteMany({});
      const stocks = await tx.inventoryStock.deleteMany({});
      const orderItems = await tx.orderItem.deleteMany({});
      const images = await tx.productImage.deleteMany({});
      const categories = await tx.productCategory.deleteMany({});
      const variants = await tx.productVariant.deleteMany({});
      const products = await tx.product.deleteMany({});
      return {
        deleted: true,
        products: products.count,
        variants: variants.count,
        images: images.count,
        stocks: stocks.count,
        stockMovements: stockMovements.count,
        reservations: reservations.count,
        cartItems: cartItems.count,
        orderItems: orderItems.count,
        categories: categories.count,
      };
    });
  }

  @Delete('products/:id')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  async deleteProduct(@Param('id') id: string) {
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id },
        select: {
          id: true,
          variants: { select: { id: true } },
        },
      });
      if (!product) throw new NotFoundException('Product not found');
      const variantIds = product.variants.map(({ id: variantId }) => variantId);
      await tx.cartItem.deleteMany({ where: { variantId: { in: variantIds } } });
      await tx.inventoryReservation.deleteMany({ where: { variantId: { in: variantIds } } });
      await tx.stockMovement.deleteMany({ where: { variantId: { in: variantIds } } });
      await tx.inventoryStock.deleteMany({ where: { variantId: { in: variantIds } } });
      await tx.orderItem.deleteMany({ where: { variantId: { in: variantIds } } });
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productCategory.deleteMany({ where: { productId: id } });
      await tx.productVariant.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
      return { id, deleted: true, archived: false };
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
        slug: true,
        name: true,
        status: true,
        publishedAt: true,
        variants: { where: { isActive: true }, select: { id: true } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.status === 'ACTIVE') {
      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        status: product.status,
        publishedAt: product.publishedAt,
      };
    }
    if (product.status !== 'DRAFT' || product.variants.length === 0)
      throw new ConflictException('A draft product with at least one active variant is required');
    return this.prisma.product.update({
      where: { id },
      data: { status: 'ACTIVE', publishedAt: new Date() },
      select: { id: true, slug: true, name: true, status: true, publishedAt: true },
    });
  }

  @Patch('products/:id/unpublish')
  @UseGuards(AccessTokenGuard, RolesGuard, PermissionsGuard)
  @Roles('ADMIN', 'PRODUCT_MANAGER')
  @Permissions('catalog:write')
  async unpublishProduct(@Param('id') id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.status !== 'ACTIVE')
      throw new ConflictException('Seul un produit publié peut être marqué indisponible');
    return this.prisma.product.update({
      where: { id },
      data: { status: 'DRAFT' },
      select: { id: true, slug: true, name: true, status: true },
    });
  }
}
