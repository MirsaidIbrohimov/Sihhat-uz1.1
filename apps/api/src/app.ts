import 'reflect-metadata';
import { Controller, Get, Global, Inject, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { json as expressJson } from 'express';
import { CONFIG, loadConfig, type Config } from './common/config';
import { Db } from './common/db';
import { ApiErrorFilter } from './common/errors';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { StaffController } from './auth/staff.controller';
import { StaffService } from './auth/staff.service';
import { PartnerRegistrationService } from './auth/partner-registration.service';
import { PartnerRegistrationController } from './auth/partner-registration.controller';
import { PasswordResetService } from './auth/password-reset.service';
import { PasswordResetController } from './auth/password-reset.controller';
import { AuthGuard, Public } from './auth/guard';
import { Sms } from './auth/sms';
import { EmailService } from './auth/email';
import { SanatoriumService } from './sanatoriums/sanatorium.service';
import { SanatoriumController } from './sanatoriums/sanatorium.controller';
import { MerchantSetupService } from './sanatoriums/merchant-setup.service';
import { InventoryService } from './inventory/inventory.service';
import { InventoryController } from './inventory/inventory.controller';
import { PricingService } from './pricing/pricing.service';
import { BookingService } from './bookings/booking.service';
import { BookingController } from './bookings/booking.controller';
import { MediaService } from './media/media.service';
import { MediaController } from './media/media.controller';
import { PaymentService } from './payments/payment.service';
import { PaymentController } from './payments/payment.controller';
import { TezcheckClient } from './payments/tezcheck.client';
import { TezcheckService } from './payments/tezcheck.service';
import { FinanceService } from './finance/finance.service';
import { FinanceController } from './finance/finance.controller';
import { BillingService } from './billing/billing.service';
import { BillingController } from './billing/billing.controller';
import { EngagementService } from './engagement/engagement.service';
import { EngagementController } from './engagement/engagement.controller';
import { CatalogService } from './catalog/catalog.service';
import { CatalogController } from './catalog/catalog.controller';
import { HomeService } from './catalog/home.service';
import { HomeController } from './catalog/home.controller';
import { AppVersionController, AppVersionService } from './catalog/app-version';
import { ReportsService } from './reports/reports.service';
import { ReportsController } from './reports/reports.controller';
import { AiService } from './ai/ai.service';
import { AiUsageService } from './ai/usage.service';
import { OutboxService } from './outbox/outbox.service';
import { FcmService } from './outbox/fcm.service';
import { NotificationRulesService } from './outbox/notification-rules.service';
import { NotificationRulesController } from './outbox/notification-rules.controller';
import { enrichOpenApi } from './common/openapi';
import { TelegramClient } from './telegram/client';
import { TelegramLinkService } from './telegram/link.service';
import { TelegramViews } from './telegram/views';
import { TelegramService } from './telegram/telegram.service';
import { TelegramController } from './telegram/telegram.controller';

@Global() @Module({ providers: [{ provide: CONFIG, useFactory: () => loadConfig() }, Db, NotificationRulesService], exports: [CONFIG, Db, NotificationRulesService] })
export class CoreModule {}
@Global() @Module({ providers: [AuthService, StaffService, PartnerRegistrationService, PasswordResetService, Sms, EmailService], controllers: [AuthController, StaffController, PartnerRegistrationController, PasswordResetController], exports: [AuthService, StaffService, PartnerRegistrationService, PasswordResetService, Sms, EmailService] })
export class AuthModule {}
@Module({ providers: [SanatoriumService,MerchantSetupService], controllers: [SanatoriumController], exports: [SanatoriumService] })
export class SanatoriumModule {}
@Global() @Module({ providers:[InventoryService,PricingService,BookingService,MediaService],controllers:[InventoryController,BookingController,MediaController],exports:[PricingService,BookingService,InventoryService] })
export class BookingModule {}
@Global() @Module({providers:[PaymentService,FinanceService,TezcheckClient,TezcheckService,AiUsageService],controllers:[PaymentController,FinanceController],exports:[PaymentService,FinanceService,TezcheckService,AiUsageService]})
export class FinanceModule {}
@Global() @Module({providers:[BillingService,EngagementService,CatalogService,HomeService,AppVersionService,ReportsService,AiService,FcmService,OutboxService,TelegramClient,TelegramLinkService,TelegramViews,TelegramService],controllers:[BillingController,EngagementController,CatalogController,HomeController,AppVersionController,ReportsController,TelegramController,NotificationRulesController],exports:[BillingService,EngagementService,CatalogService,AppVersionService,ReportsService,AiService,FcmService,OutboxService,TelegramClient,TelegramLinkService,TelegramService]})
export class OperationsModule {}
@Controller('health') @Public()
class HealthController {
  constructor(@Inject(Db) private readonly db: Db) {}
  @Get('live') live() { return { status: 'ok', service: 'sihhat-api' }; }
  @Get('ready') async ready() { await this.db.$queryRaw`SELECT 1`; return { status: 'ok', database: 'ready' }; }
}
@Controller() @Public()
class RootController {
  @Get() root() { return { status: 'ok', service: 'sihhat-api' }; }
}
@Module({ imports: [CoreModule, AuthModule, SanatoriumModule, BookingModule,FinanceModule,OperationsModule], controllers: [HealthController, RootController], providers: [{ provide: APP_GUARD, useClass: AuthGuard }] })
export class AppModule {}

export async function createApp(options: { quiet?: boolean; swagger?: boolean } = {}) {
  const app = await NestFactory.create(AppModule, { bodyParser:false, logger: options.quiet ? false : ['log','warn','error'] });
  const config = app.get<Config>(CONFIG);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());
  app.use(expressJson({limit:'24mb',verify:(req, _res, buffer)=>{if(req.url?.split('?')[0]==='/payments/tezcheck')(req as Request & {rawBody?:Buffer}).rawBody=Buffer.from(buffer);}}));
  const express = app.getHttpAdapter().getInstance();
  express.set('trust proxy', config.TRUST_PROXY === 'private' ? ['loopback', 'uniquelocal'] : false);
  express.set('json replacer', (_key: string, value: unknown) => typeof value === 'bigint' ? value.toString() : value);
  app.use((req: Request & { requestId?: string }, res: Response, next: NextFunction) => {
    req.requestId = randomUUID(); res.setHeader('X-Request-ID', req.requestId);
    if (config.PUBLIC_DEMO_ENABLED) res.setHeader('Cache-Control', 'no-store');
    const started = Date.now();
    if (!options.quiet) res.on('finish', () => console.log(JSON.stringify({ request_id: req.requestId, method: req.method, path: req.path, status: res.statusCode, elapsed_ms: Date.now()-started })));
    next();
  });
  app.enableCors({ origin: config.CORS_ORIGINS.split(','), credentials: true, allowedHeaders: ['Content-Type','Authorization','X-CSRF-Token','Idempotency-Key','X-App-Version','X-App-Build','X-Device-Label'] });
  app.useGlobalFilters(new ApiErrorFilter());
  app.enableShutdownHooks();
  const definition = new DocumentBuilder().setTitle('Sihhat uz API').setDescription('UZS summalari tiyin birligida string. Staff: HttpOnly cookie + X-CSRF-Token; Android: Bearer.').setVersion('1.0').addBearerAuth().addCookieAuth('sihhat_access').build();
  const document = enrichOpenApi(SwaggerModule.createDocument(app, definition));
  if (options.swagger !== false && !config.PUBLIC_DEMO_ENABLED) SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: '/openapi.json' });
  return { app, config, document };
}
