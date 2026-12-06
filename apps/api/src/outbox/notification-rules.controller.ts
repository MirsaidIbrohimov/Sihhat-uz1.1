import { Body, Controller, Get, Inject, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentActor, Roles } from '../auth/guard';
import type { Actor } from '../auth/permissions';
import { NotificationRulesService } from './notification-rules.service';

@ApiTags('Bildirishnoma qoidalari')
@Controller('superadmin/notification-rules')
@Roles('SUPERADMIN')
export class NotificationRulesController {
  constructor(
    @Inject(NotificationRulesService)
    private readonly rules: NotificationRulesService,
  ) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.rules.list(actor);
  }

  @Patch()
  update(@CurrentActor() actor: Actor, @Body() body: unknown) {
    return this.rules.update(actor, body);
  }

  @Post('bulk')
  bulkUpdate(@CurrentActor() actor: Actor, @Body() body: unknown) {
    return this.rules.bulkUpdate(actor, body);
  }

  @Post('reset')
  reset(@CurrentActor() actor: Actor, @Body() body: unknown) {
    return this.rules.reset(actor, body);
  }
}
