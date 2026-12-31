import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductTier } from '../../../generated/prisma/client';

export class CreateVariantDto {
  @ApiProperty({ maxLength: 100 }) @IsString() @MaxLength(100) sku!: string;
  @ApiProperty({ maxLength: 160 }) @IsString() @MaxLength(160) name!: string;
  @ApiPropertyOptional({ description: 'Whole XAF amount; omitted to inherit the product price.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  priceOverride?: number;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;
  @ApiPropertyOptional({ minimum: 0, description: 'Initial available stock for this variant.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  initialStock?: number;
}

export class CreateProductImageDto {
  @ApiProperty({ maxLength: 2048 })
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  url!: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  altText?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  colorName?: string;

  @ApiPropertyOptional({ pattern: '^#[0-9A-Fa-f]{6}$' })
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  colorHex?: string;
}

export class CreateProductDto {
  @ApiProperty({ maxLength: 180 }) @IsString() @MaxLength(180) slug!: string;
  @ApiProperty({ maxLength: 200 }) @IsString() @MaxLength(200) name!: string;
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ description: 'English description; auto-translated when omitted.' })
  @IsOptional()
  @IsString()
  descriptionEn?: string;
  @ApiPropertyOptional({ maxLength: 2048 })
  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  videoUrl?: string;
  @ApiProperty({ minimum: 0, description: 'Whole XAF amount.' }) @IsInt() @Min(0) price!: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional({ enum: ProductTier, default: ProductTier.MID })
  @IsEnum(ProductTier)
  tier: ProductTier = ProductTier.MID;
  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  categoryIds?: string[];
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Warehouse that receives the initial variant stock.',
  })
  @IsOptional()
  @IsUUID()
  warehouseId?: string;
  @ApiProperty({ type: [CreateVariantDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  variants!: CreateVariantDto[];

  @ApiPropertyOptional({ type: [CreateProductImageDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductImageDto)
  images?: CreateProductImageDto[];
}
