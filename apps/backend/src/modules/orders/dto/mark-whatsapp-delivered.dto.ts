import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class MarkWhatsAppDeliveredDto {
  @ApiProperty({ minimum: 0, description: 'Final amount actually paid, in XAF.' })
  @IsInt()
  @Min(0)
  actualSaleAmount!: number;
}
