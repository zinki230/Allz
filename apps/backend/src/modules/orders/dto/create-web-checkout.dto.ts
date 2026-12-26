import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

class WebCheckoutLineDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() variantId!: string;
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) quantity!: number;
}

export class CreateWebCheckoutDto {
  @ApiProperty({ type: [WebCheckoutLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => WebCheckoutLineDto)
  items!: WebCheckoutLineDto[];
  @ApiProperty({ maxLength: 160 }) @IsString() @MaxLength(160) recipientName!: string;
  @ApiProperty({ maxLength: 32 }) @IsString() @MaxLength(32) phone!: string;
  @ApiProperty({ maxLength: 120 }) @IsString() @MaxLength(120) city!: string;
  @ApiProperty({ maxLength: 120 }) @IsString() @MaxLength(120) neighborhood!: string;
  @ApiPropertyOptional({ maxLength: 240 })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  street?: string;
  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  instructions?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() @MaxLength(320) email?: string;
}
