import { Body, Controller, Get, Inject, Param, Patch, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBody, ApiTags, ApiOperation } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService, staffLoginInput, otpRequestInput, otpVerifyInput, changePasswordInput, partnerForgotPasswordInput } from './auth.service';
import { Public, CurrentActor, Roles, AccountantAccess, type ApiRequest } from './guard';
import type { Actor } from './permissions';
import { parse } from '../common/errors';
import { extractRequestMeta } from '../common/request-meta';

export const apiSchema = (schema: z.ZodType) => z.toJSONSchema(schema, { unrepresentable: 'any', io: 'input' }) as any;
@ApiTags('Kirish va profil')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}
  private web(response: Response, result: any) {
    const secure = this.auth.config.NODE_ENV === 'production';
    const common = { secure, sameSite: 'lax' as const, path: '/' };
    response.cookie('sihhat_access', result.access_token, { ...common, httpOnly: true, expires: new Date(result.expires_at) });
    response.cookie('sihhat_refresh', result.refresh_token, { ...common, httpOnly: true, expires: new Date(result.refresh_expires_at) });
    response.cookie('sihhat_csrf', result.csrf_token, { ...common, httpOnly: false, expires: new Date(result.refresh_expires_at) });
    return { user: result.user, expires_at: result.expires_at, csrf_token: result.csrf_token };
  }
  @Public() @Post('staff/login') @ApiOperation({ summary: 'Xodim login; superadmin uchun MFA' }) @ApiBody({ schema: apiSchema(staffLoginInput) })
  async login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const meta = extractRequestMeta(req, 'WEB');
    return this.web(res, await this.auth.login(body, meta.rateLimitIp, meta.userAgent ?? '', meta));
  }
  @Public() @Post('partner-forgot-password') @ApiOperation({ summary: 'Hamkor parolni tiklash so‘rovi' }) @ApiBody({ schema: apiSchema(partnerForgotPasswordInput) })
  partnerForgotPassword(@Body() body: unknown, @Req() req: Request) { return this.auth.partnerForgotPassword(body, extractRequestMeta(req, 'WEB')); }
  @Public() @Post('customer/otp/request') @ApiBody({ schema: apiSchema(otpRequestInput) })
  requestOtp(@Body() body: unknown, @Req() req: Request) { return this.auth.requestOtp(body, req.ip ?? 'unknown'); }
  @Public() @Post('customer/otp/verify') @ApiBody({ schema: apiSchema(otpVerifyInput) })
  verifyOtp(@Body() body: unknown, @Req() req: Request) {
    const meta = extractRequestMeta(req, 'MOBILE');
    return this.auth.verifyOtp(body, meta.rateLimitIp, meta);
  }
  @Public() @Post('refresh')
  async refresh(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const hasBodyRefreshToken = Boolean(
      body && typeof body === 'object' && typeof (body as Record<string, unknown>).refresh_token === 'string',
    );
    if (!hasBodyRefreshToken && req.cookies?.sihhat_refresh) {
      const meta = extractRequestMeta(req, 'WEB');
      return this.web(res, await this.auth.refresh(req.cookies.sihhat_refresh, 'WEB', req.header('X-CSRF-Token'), req.header('Origin'), meta));
    }
    const meta = extractRequestMeta(req, 'MOBILE');
    const input = parse(z.object({ refresh_token: z.string().min(32).max(128) }).strict(), body);
    return this.auth.refresh(input.refresh_token, 'MOBILE', undefined, undefined, meta);
  }
  @Get('me') @AccountantAccess()
  async me(@CurrentActor() actor: Actor, @Req() req: ApiRequest) {
    const channel = req.headers.authorization?.startsWith('Bearer ') ? 'MOBILE' : 'WEB';
    await this.auth.hydrateSessionMeta(actor.sessionId, extractRequestMeta(req, channel));
    return { ...actor, csrf_token: req.cookies?.sihhat_csrf ?? null };
  }
  @Post('logout') @AccountantAccess()
  async logout(@CurrentActor() actor: Actor, @Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const isBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!isBearer && !this.auth.config.PUBLIC_DEMO_ENABLED) {
      for (const name of ['sihhat_access', 'sihhat_refresh', 'sihhat_csrf']) res.clearCookie(name, { path: '/' });
    }
    const channel = isBearer ? 'MOBILE' : 'WEB';
    const meta = extractRequestMeta(req, channel);
    return this.auth.logout(actor, body, meta);
  }
  @Post('activity') @Roles('STAFF', 'SUPERADMIN') @AccountantAccess()
  async activity(@CurrentActor() actor: Actor, @Req() req: Request) {
    await this.auth.hydrateSessionMeta(actor.sessionId, extractRequestMeta(req, 'WEB'));
    return this.auth.activity(actor);
  }
  @Post('heartbeat') @AccountantAccess()
  async heartbeat(@CurrentActor() actor: Actor, @Req() req: Request) {
    const channel = req.headers.authorization?.startsWith('Bearer ') ? 'MOBILE' : 'WEB';
    await this.auth.hydrateSessionMeta(actor.sessionId, extractRequestMeta(req, channel));
    return this.auth.heartbeat(actor);
  }
  @Post('change-password') @AccountantAccess() @ApiBody({ schema: apiSchema(changePasswordInput) })
  changePassword(@CurrentActor() actor: Actor, @Body() body: unknown) { return this.auth.changePassword(actor, body); }
  @Get('sessions') @Roles('STAFF', 'SUPERADMIN') @AccountantAccess()
  async sessions(@CurrentActor() a: Actor, @Req() req: Request) {
    await this.auth.hydrateSessionMeta(a.sessionId, extractRequestMeta(req, 'WEB'));
    return this.auth.sessions(a);
  }
  @Get('login-history') @AccountantAccess()
  loginHistory(@CurrentActor() a: Actor, @Query() q: unknown) { return this.auth.loginHistory(a, q); }
  @Post('sessions/revoke-others') @Roles('STAFF', 'SUPERADMIN') @AccountantAccess()
  revokeOthers(@CurrentActor() a: Actor, @Req() req: Request) { return this.auth.revokeOtherSessions(a, extractRequestMeta(req, 'WEB')); }
  @Post('sessions/:id/revoke') @Roles('STAFF', 'SUPERADMIN') @AccountantAccess()
  revokeSession(@CurrentActor() a: Actor, @Param('id') id: string, @Req() req: Request) { return this.auth.revokeSession(a, id, extractRequestMeta(req, 'WEB')); }
  @Patch('profile') @AccountantAccess()
  profile(@CurrentActor() actor: Actor, @Body() body: unknown) { return this.auth.profile(actor, body); }
  @Post('customer/phone-change/request') @Roles('CUSTOMER') phoneRequest(@CurrentActor() a:Actor,@Body() b:unknown){return this.auth.phoneChangeRequest(a,b);}
  @Post('customer/phone-change/confirm') @Roles('CUSTOMER') phoneConfirm(@CurrentActor() a:Actor,@Body() b:unknown){return this.auth.phoneChangeConfirm(a,b);}
}
