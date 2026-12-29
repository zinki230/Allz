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
import { AboutPageDto } from '../dto/about-page.dto';

@ApiTags('content')
@Controller()
export class AboutController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get('content/about')
  async getAboutPage() {
    const setting = await this.prisma.setting.findUnique({ where: { key: 'site.about' } });
    return setting?.value ?? null;
  }

  @Put('admin/content/about')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN')
  async saveAboutPage(
    @Body() body: AboutPageDto,
    @Req() request: Request & { user?: AuthenticatedUser },
  ) {
    return this.prisma.setting.upsert({
      where: { key: 'site.about' },
      update: {
        value: body as unknown as Prisma.InputJsonValue,
        updatedById: request.user?.id ?? null,
        description: 'Public About Allz page content',
      },
      create: {
        key: 'site.about',
        value: body as unknown as Prisma.InputJsonValue,
        updatedById: request.user?.id ?? null,
        description: 'Public About Allz page content',
      },
      select: { key: true, value: true, updatedAt: true },
    });
  }
}
