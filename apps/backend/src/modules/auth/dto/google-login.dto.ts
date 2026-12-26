import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class GoogleLoginDto {
  @ApiProperty({
    description: 'Google OpenID Connect ID token returned by Google Identity Services',
  })
  @IsString()
  @MinLength(20)
  credential!: string;
}
