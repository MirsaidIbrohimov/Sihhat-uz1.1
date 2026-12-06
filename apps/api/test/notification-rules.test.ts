import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { setup, Client, staff, testPassword } from './helpers';
import { EmailService } from '../src/auth/email';
import { OutboxService } from '../src/outbox/outbox.service';
import { NOTIFICATION_RULE_CATALOG } from '../src/outbox/notification-rules.catalog';

let ctx: Awaited<ReturnType<typeof setup>>;

before(async () => {
  ctx = await setup();
});

after(async () => {
  await ctx?.app.close();
});

test('Superadmin Notification Rules API: RBAC, single/channel toggle, bulk toggle, reset and real Outbox/Email enforcement', async () => {
  const emailSvc = ctx.app.get(EmailService);
  const outbox = ctx.app.get(OutboxService);
  emailSvc.sentAlerts.length = 0;

  // Create sanatorium and partner director to verify 403 RBAC
  const sanRes = await ctx.admin.call('/superadmin/sanatoriums', 'POST', { name: 'Bildirishnoma Sinov Sanatoriyasi' });
  assert.equal(sanRes.status, 201);
  const director = await staff(ctx.admin, 'QoidaDirektor', '+998901239900', sanRes.body.id, true);

  // Partner staff gets 403 on all notification-rules endpoints
  assert.equal((await director.client.call('/superadmin/notification-rules')).status, 403);
  assert.equal(
    (await director.client.call('/superadmin/notification-rules', 'PATCH', { topic: 'booking.created', enabled: false })).status,
    403,
  );
  assert.equal(
    (await director.client.call('/superadmin/notification-rules/bulk', 'POST', { category: 'bookings', enabled: false })).status,
    403,
  );
  assert.equal((await director.client.call('/superadmin/notification-rules/reset', 'POST', {})).status, 403);

  // Superadmin GET returns complete catalog enabled by default
  const initial = await ctx.admin.call('/superadmin/notification-rules');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.summary.total, NOTIFICATION_RULE_CATALOG.length);
  assert.equal(initial.body.summary.enabled_count, NOTIFICATION_RULE_CATALOG.length);
  assert.equal(initial.body.summary.disabled_count, 0);

  // Configure Superadmin email + Telegram account to test all channels end-to-end
  await ctx.admin.call('/auth/profile', 'PATCH', { email: 'rules.superadmin@example.com' });
  const adminUser = await ctx.db.user.findUniqueOrThrow({ where: { login: 'admin.test' } });
  await ctx.db.telegramAccount.create({
    data: {
      userId: adminUser.id,
      telegramUserId: '777666555',
      chatId: '777666555',
      displayName: 'Rules Superadmin TG',
      username: 'rules_superadmin_tg',
      notificationsEnabled: true,
    },
  });

  const cfg = (outbox as any).config;
  const prevTgMode = cfg.TELEGRAM_MODE;
  cfg.TELEGRAM_MODE = 'webhook';

  try {
    // 1. Disable partner.password_reset_requested completely
    const disableRes = await ctx.admin.call('/superadmin/notification-rules', 'PATCH', {
      topic: 'partner.password_reset_requested',
      enabled: false,
    });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.body.summary.disabled_count, 1);

    const anon = new Client(ctx.base);
    const forgot1 = await anon.call('/auth/partner-forgot-password', 'POST', {
      login: 'qoidadirektor',
      phone: '+998901239900',
      note: 'O‘chirilgan holat testi',
    });
    assert.equal(forgot1.status, 201);
    await outbox.tick();

    assert.equal(
      emailSvc.sentAlerts.filter((a) => a.topic === 'partner.password_reset_requested').length,
      0,
      'Disabled rule must suppress admin email alert',
    );
    const deliveriesDisabled = await ctx.db.notificationDelivery.findMany({
      where: { userId: adminUser.id, payload: { path: ['topic'], equals: 'partner.password_reset_requested' } },
    });
    assert.equal(deliveriesDisabled.length, 0, 'Disabled rule must suppress IN_APP, TELEGRAM and EMAIL deliveries');

    // 2. Re-enable topic, but disable ONLY email_enabled
    const emailOffRes = await ctx.admin.call('/superadmin/notification-rules', 'PATCH', {
      topic: 'partner.password_reset_requested',
      enabled: true,
      email_enabled: false,
    });
    assert.equal(emailOffRes.status, 200);
    assert.equal(emailOffRes.body.summary.disabled_count, 0);
    assert.equal(emailOffRes.body.summary.customized_count, 1);

    const forgot2 = await anon.call('/auth/partner-forgot-password', 'POST', {
      login: 'qoidadirektor',
      phone: '+998901239900',
      note: 'Faqat email o‘chiq testi',
    });
    assert.equal(forgot2.status, 201);
    await outbox.tick();

    assert.equal(
      emailSvc.sentAlerts.filter((a) => a.topic === 'partner.password_reset_requested').length,
      0,
      'Channel-level email_enabled=false must suppress EMAIL only',
    );
    const deliveriesEmailOff = await ctx.db.notificationDelivery.findMany({
      where: { userId: adminUser.id, payload: { path: ['topic'], equals: 'partner.password_reset_requested' } },
    });
    const channels = deliveriesEmailOff.map((d) => d.channel).sort();
    assert.deepEqual(channels, ['IN_APP', 'TELEGRAM']);

    // 3. Test direct-IN_APP suppression on announcements (message.created)
    const msgOffRes = await ctx.admin.call('/superadmin/notification-rules', 'PATCH', {
      topic: 'message.created',
      enabled: false,
    });
    assert.equal(msgOffRes.status, 200);
    const broadcastRes = await ctx.admin.call('/superadmin/announcements', 'POST', {
      target: 'PARTNERS',
      title: 'Sinov e’loni',
      body: 'Bu e’lon bildirishnomasi o‘chirilgan',
      kind: 'MESSAGE',
    });
    assert.equal(broadcastRes.status, 201);
    await outbox.tick();

    const dirNotifs = await director.client.call('/notifications');
    assert.equal(dirNotifs.status, 200);
    assert.equal(
      (dirNotifs.body as any[]).filter((n) => n.payload?.topic === 'message.created').length,
      0,
      'Disabled message.created must not appear in notifications feed',
    );

    // 4. Bulk disable category + reset all back to defaults
    const bulkRes = await ctx.admin.call('/superadmin/notification-rules/bulk', 'POST', {
      category: 'bookings',
      enabled: false,
    });
    assert.equal(bulkRes.status, 201);
    const bookingsCat = bulkRes.body.categories.find((c: any) => c.id === 'bookings');
    assert.equal(bookingsCat.enabled_count, 0);

    const resetRes = await ctx.admin.call('/superadmin/notification-rules/reset', 'POST', {});
    assert.equal(resetRes.status, 201);
    assert.equal(resetRes.body.summary.disabled_count, 0);
    assert.equal(resetRes.body.summary.customized_count, 0);

    // 5. Audit logs must record the rule changes
    const auditRes = await ctx.admin.call('/superadmin/audit?action=notification_rule.updated');
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.total >= 2);
  } finally {
    cfg.TELEGRAM_MODE = prevTgMode;
    void testPassword;
  }
});
