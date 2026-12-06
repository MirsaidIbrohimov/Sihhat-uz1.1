import { Body, Controller, Get, Inject, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentActor, Roles } from './guard';
import type { Actor } from './permissions';
import { apiSchema } from './auth.controller';
import { extractRequestMeta } from '../common/request-meta';
import {
  PasswordResetService,
  passwordResetRejectInput,
  passwordResetResolveInput,
} from './password-reset.service';

@ApiTags('Parol tiklash arizalari')
@Roles('SUPERADMIN')
@Controller('superadmin/password-resets')
export class PasswordResetController {
  constructor(
    @Inject(PasswordResetService)
    private readonly service: PasswordResetService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Superadmin uchun parol tiklash arizalari ro‘yxati' })
  list(@CurrentActor() actor: Actor, @Query() q: unknown) {
    return this.service.list(actor, q);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Parol tiklash arizasi tafsilotlari' })
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.service.get(actor, id);
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Parol tiklash arizasini bajarish: xodimga yangi parol o‘rnatish va sessiyalarni yopish' })
  @ApiBody({ schema: apiSchema(passwordResetResolveInput) })
  resolve(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.service.resolve(actor, id, body, extractRequestMeta(req, 'WEB'));
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Parol tiklash arizasini sabab bilan rad etish' })
  @ApiBody({ schema: apiSchema(passwordResetRejectInput) })
  reject(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.reject(actor, id, body);
  }
}
