import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class LocalizedContentDto {
  @ApiProperty({ maxLength: 1000 })
  @IsDefined()
  @IsString()
  @MaxLength(1000)
  fr!: string;

  @ApiProperty({ maxLength: 1000 })
  @IsDefined()
  @IsString()
  @MaxLength(1000)
  en!: string;
}

export class AboutSectionDto {
  @ApiProperty({ type: LocalizedContentDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => LocalizedContentDto)
  title!: LocalizedContentDto;

  @ApiProperty({ type: [LocalizedContentDto], maxItems: 20 })
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => LocalizedContentDto)
  paragraphs!: LocalizedContentDto[];
}

export class AboutPageDto {
  @ApiProperty({ type: LocalizedContentDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => LocalizedContentDto)
  title!: LocalizedContentDto;

  @ApiProperty({ type: LocalizedContentDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => LocalizedContentDto)
  intro!: LocalizedContentDto;

  @ApiProperty({ type: [AboutSectionDto], maxItems: 20 })
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => AboutSectionDto)
  sections!: AboutSectionDto[];
}
