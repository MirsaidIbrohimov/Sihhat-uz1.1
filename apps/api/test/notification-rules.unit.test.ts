import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  NOTIFICATION_RULE_CATALOG,
  NOTIFICATION_RULE_CATEGORIES,
} from '../src/outbox/notification-rules.catalog';
import { NotificationRulesService } from '../src/outbox/notification-rules.service';
import { OutboxService } from '../src/outbox/outbox.service';
import { EngagementService } from '../src/engagement/engagement.service';
import { PartnerRegistrationService } from '../src/auth/partner-registration.service';
import { TelegramService } from '../src/telegram/telegram.service';

function createMockDb() {
  const rules = new Map<string, any>();
  const audits: any[] = [];
  const deliveries: any[] = [];
  const events = new Map<string, any>();
  const messages: any[] = [];
  const receipts: any[] = [];

  const tx: any = {
    $executeRaw: async () => 1,
    $queryRaw: async () => [],
    notificationRule: {
      findUnique: async ({ where }: any) => rules.get(where.topic) ?? null,
      findMany: async ({ where }: any = {}) => {
        const list = [...rules.values()];
        if (where?.topic?.in) {
          const set = new Set(where.topic.in);
          return list.filter((r) => set.has(r.topic));
        }
        return list;
      },
      upsert: async ({ where, create, update }: any) => {
        const prev = rules.get(where.topic);
        const now = new Date();
        const next = prev
          ? { ...prev, ...update, updatedAt: now }
          : { ...create, createdAt: now, updatedAt: now };
        rules.set(where.topic, next);
        return next;
      },
      deleteMany: async ({ where }: any = {}) => {
        if (where?.topic?.in) {
          const set = new Set(where.topic.in);
          for (const key of set) rules.delete(key);
        } else {
          rules.clear();
        }
        return { count: 1 };
      },
    },
    user: {
      findMany: async ({ where }: any = {}) => {
        if (where?.id?.in) {
          return where.id.in.map((id: string) => ({
            id,
            kind: id === 'admin-1' ? 'SUPERADMIN' : 'CUSTOMER',
            name: id === 'admin-1' ? 'Bosh Admin' : 'Mijoz',
          }));
        }
        return [{ id: 'admin-1', name: 'Bosh Admin' }];
      },
      findUnique: async ({ where }: any) =>
        where.id === 'admin-1'
          ? {
              id: 'admin-1',
              kind: 'SUPERADMIN',
              status: 'ACTIVE',
              name: 'Bosh Admin',
              email: 'admin@example.com',
              login: 'admin',
            }
          : null,
    },
    telegramAccount: {
      findUnique: async ({ where }: any) =>
        where.userId === 'admin-1'
          ? { id: 'tg-1', userId: 'admin-1', chatId: '12345', notificationsEnabled: true, blockedAt: null }
          : null,
    },
    auditLog: {
      create: async ({ data }: any) => {
        audits.push(data);
        return data;
      },
    },
    outboxEvent: {
      create: async ({ data }: any) => {
        const ev = { id: `ev-${events.size + 1}`, ...data, processedAt: null };
        events.set(ev.id, ev);
        return ev;
      },
      findUniqueOrThrow: async ({ where }: any) => events.get(where.id),
      update: async ({ where, data }: any) => {
        const prev = events.get(where.id);
        const next = { ...prev, ...data };
        events.set(where.id, next);
        return next;
      },
    },
    message: {
      create: async ({ data }: any) => {
        const m = { id: `msg-${messages.length + 1}`, ...data, createdAt: new Date() };
        messages.push(m);
        return m;
      },
      findMany: async () => messages,
    },
    messageRecipient: {
      createMany: async ({ data }: any) => {
        for (const item of data) receipts.push({ id: `mr-${receipts.length + 1}`, ...item, readAt: null });
        return { count: data.length };
      },
      findMany: async ({ where }: any) => receipts.filter((r) => r.userId === where.userId),
    },
    notificationDelivery: {
      upsert: async ({ create }: any) => {
        deliveries.push({ id: `nd-${deliveries.length + 1}`, ...create });
        return create;
      },
      createMany: async ({ data }: any) => {
        for (const item of data) deliveries.push({ id: `nd-${deliveries.length + 1}`, ...item });
        return { count: data.length };
      },
      findMany: async ({ where }: any) =>
        deliveries.filter(
          (d) =>
            (!where?.userId || d.userId === where.userId) &&
            (!where?.channel || d.channel === where.channel),
        ),
      update: async ({ where, data }: any) => {
        const row = deliveries.find((d) => d.id === where.id);
        if (row) Object.assign(row, data);
        return row;
      },
    },
  };

  const db: any = {
    ...tx,
    atomic: async <T>(fn: (t: any) => Promise<T>) => fn(tx),
  };

  return { db, rules, audits, deliveries, events, messages, receipts };
}

const superadminActor: any = {
  id: 'admin-1',
  kind: 'SUPERADMIN',
  name: 'Bosh Admin',
  sessionId: 'sess-1',
  mustChangePassword: false,
  memberships: [],
};

const staffActor: any = {
  id: 'staff-1',
  kind: 'STAFF',
  name: 'Direktor',
  sessionId: 'sess-2',
  mustChangePassword: false,
  memberships: [],
};

test('NotificationRulesService catalog covers all categories, rejects non-superadmin, updates single/bulk/reset with audit', async () => {
  const { db, audits } = createMockDb();
  const service = new NotificationRulesService(db);

  // Staff cannot access or modify
  await assert.rejects(() => service.list(staffActor), (e: any) => e?.status === 403);
  await assert.rejects(
    () => service.update(staffActor, { topic: 'booking.created', enabled: false }),
    (e: any) => e?.status === 403,
  );

  // Default state: all catalog items enabled
  const initial = await service.list(superadminActor);
  assert.equal(initial.categories.length, NOTIFICATION_RULE_CATEGORIES.length);
  assert.equal(initial.summary.total, NOTIFICATION_RULE_CATALOG.length);
  assert.equal(initial.summary.enabled_count, NOTIFICATION_RULE_CATALOG.length);
  assert.equal(initial.summary.disabled_count, 0);
  assert.equal(initial.summary.customized_count, 0);

  // Unknown topic fails with 404
  await assert.rejects(
    () => service.update(superadminActor, { topic: 'nonexistent.topic', enabled: false }),
    (e: any) => e?.status === 404,
  );

  // Single rule toggle OFF
  const afterDisable = await service.update(superadminActor, {
    topic: 'auth.bruteforce_alert',
    enabled: false,
  });
  assert.equal(afterDisable.summary.disabled_count, 1);
  assert.equal(afterDisable.summary.customized_count, 1);
  const brute = afterDisable.rules.find((r) => r.topic === 'auth.bruteforce_alert')!;
  assert.equal(brute.enabled, false);
  assert.equal(brute.updated_by_name, 'Bosh Admin');
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'EMAIL'), false);
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'TELEGRAM'), false);
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'IN_APP'), false);

  // Channel-only toggle: re-enable topic, disable only EMAIL
  await service.update(superadminActor, {
    topic: 'auth.bruteforce_alert',
    enabled: true,
    email_enabled: false,
  });
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'EMAIL'), false);
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'TELEGRAM'), true);
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'IN_APP'), true);

  // Bulk disable entire category
  const afterBulk = await service.bulkUpdate(superadminActor, {
    category: 'bookings',
    enabled: false,
  });
  const bookingsCat = afterBulk.categories.find((c) => c.id === 'bookings')!;
  assert.equal(bookingsCat.enabled_count, 0);
  assert.equal(bookingsCat.disabled_count, bookingsCat.total);
  assert.equal(await service.isChannelEnabled('booking.created', 'IN_APP'), false);

  // Reset restores defaults
  const afterReset = await service.reset(superadminActor, {});
  assert.equal(afterReset.summary.disabled_count, 0);
  assert.equal(afterReset.summary.customized_count, 0);
  assert.equal(await service.isChannelEnabled('booking.created', 'IN_APP'), true);
  assert.equal(await service.isChannelEnabled('auth.bruteforce_alert', 'EMAIL'), true);

  // Audit entries created for each mutation
  const actions = audits.map((a) => a.action);
  assert.deepEqual(actions, [
    'notification_rule.updated',
    'notification_rule.updated',
    'notification_rule.bulk_updated',
    'notification_rule.reset',
  ]);
});

test('OutboxService.process respects NotificationRulesService master and per-channel toggles', async () => {
  const { db, deliveries, events } = createMockDb();
  const rulesService = new NotificationRulesService(db);
  const outbox = new OutboxService(
    db,
    { TELEGRAM_MODE: 'webhook', PUSH_ADAPTER: 'local', NODE_ENV: 'test' } as any,
    { sendAdminAlert: async () => 'SENT' } as any,
    undefined,
    rulesService,
  );

  // 1. Disabled topic produces ZERO deliveries
  await rulesService.update(superadminActor, {
    topic: 'partner.password_reset_requested',
    enabled: false,
  });
  events.set('ev-1', {
    id: 'ev-1',
    topic: 'partner.password_reset_requested',
    payload: { recipient_ids: ['admin-1'], attempted_login: 'demo' },
    processedAt: null,
  });
  await outbox.process('ev-1');
  assert.equal(deliveries.length, 0);
  assert.ok(events.get('ev-1').processedAt instanceof Date);

  // 2. Re-enabled with EMAIL off & TELEGRAM on -> creates IN_APP + TELEGRAM, skips EMAIL
  await rulesService.update(superadminActor, {
    topic: 'partner.password_reset_requested',
    enabled: true,
    email_enabled: false,
    telegram_enabled: true,
    in_app_enabled: true,
  });
  events.set('ev-2', {
    id: 'ev-2',
    topic: 'partner.password_reset_requested',
    payload: { recipient_ids: ['admin-1'], attempted_login: 'demo' },
    processedAt: null,
  });
  await outbox.process('ev-2');
  const channels2 = deliveries.filter((d) => d.eventId === 'ev-2').map((d) => d.channel).sort();
  assert.deepEqual(channels2, ['IN_APP', 'TELEGRAM']);

  // 3. Re-enable EMAIL & turn off TELEGRAM -> creates IN_APP + EMAIL, skips TELEGRAM
  await rulesService.update(superadminActor, {
    topic: 'partner.password_reset_requested',
    email_enabled: true,
    telegram_enabled: false,
  });
  events.set('ev-3', {
    id: 'ev-3',
    topic: 'partner.password_reset_requested',
    payload: { recipient_ids: ['admin-1'], attempted_login: 'demo' },
    processedAt: null,
  });
  await outbox.process('ev-3');
  const channels3 = deliveries.filter((d) => d.eventId === 'ev-3').map((d) => d.channel).sort();
  assert.deepEqual(channels3, ['EMAIL', 'IN_APP']);
});

test('EngagementService, PartnerRegistrationService and TelegramService honor disabled notification rules', async () => {
  const { db, deliveries } = createMockDb();
  const rulesService = new NotificationRulesService(db);

  // 1. EngagementService: message.created disabled suppresses direct IN_APP delivery and synthetic feed fallback
  await rulesService.update(superadminActor, { topic: 'message.created', enabled: false });
  const engagement = new EngagementService(db, undefined, undefined, rulesService);
  const custUuid = '11111111-2222-4333-8444-555555555555';
  await engagement.send(superadminActor, {
    title: 'Sinov e’loni',
    body: 'O‘chirilgan bildirishnoma testi',
    kind: 'MESSAGE',
    recipient_ids: [custUuid],
  });
  assert.equal(deliveries.length, 0, 'Direct IN_APP delivery must be suppressed when message.created is disabled');
  const feedWhenDisabled = await engagement.notifications({ id: custUuid, kind: 'CUSTOMER' } as any);
  assert.equal(feedWhenDisabled.length, 0, 'Synthetic MessageRecipient fallback must be suppressed when message.created is disabled');

  // Re-enable -> synthetic feed works again
  await rulesService.update(superadminActor, { topic: 'message.created', enabled: true });
  const feedWhenEnabled = await engagement.notifications({ id: custUuid, kind: 'CUSTOMER' } as any);
  assert.equal(feedWhenEnabled.length, 1);

  // 2. PartnerRegistrationService.reject: partner.registration_rejected email disabled -> SKIPPED
  const rejectedEmails: any[] = [];
  const regId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  const partnerDb: any = {
    ...db,
    partnerRegistration: {
      findUnique: async () => ({
        id: regId,
        status: 'PENDING',
        version: 1,
        applicantName: 'Azizbek',
        username: 'aziz_san',
        email: 'aziz@example.com',
        sanatoriumName: 'Chortoq',
      }),
      update: async ({ data }: any) => ({
        id: regId,
        status: data.status,
        version: 2,
        applicantName: 'Azizbek',
        username: 'aziz_san',
        email: 'aziz@example.com',
        sanatoriumName: 'Chortoq',
        decisionReason: data.decisionReason,
      }),
    },
  };
  partnerDb.atomic = async <T>(fn: (t: any) => Promise<T>) => fn(partnerDb);
  const partnerReg = new PartnerRegistrationService(
    partnerDb,
    {} as any,
    {
      sendPartnerAccountRejected: async (p: any) => {
        rejectedEmails.push(p);
        return 'SENT';
      },
    } as any,
    rulesService,
  );
  await rulesService.update(superadminActor, { topic: 'partner.registration_rejected', enabled: false });
  const rejResult = await partnerReg.reject(superadminActor, regId, { reason: 'Ma’lumotlar to‘liq emas' });
  assert.equal(rejResult.email_status, 'SKIPPED');
  assert.equal(rejectedEmails.length, 0);

  // 3. TelegramService.flushNotifications cancels already-queued delivery when topic disabled on TELEGRAM
  await rulesService.update(superadminActor, { topic: 'booking.created', telegram_enabled: false });
  const pendingRow: any = {
    id: 'tg-delivery-1',
    userId: 'admin-1',
    channel: 'TELEGRAM',
    status: 'PENDING',
    payload: { topic: 'booking.created', booking_id: 'b-1' },
    attempts: 1,
  };
  let claimed = false;
  const tgUpdates: any[] = [];
  const tgDb: any = {
    ...db,
    $queryRaw: async () => {
      if (claimed) return [];
      claimed = true;
      return [{ id: pendingRow.id }];
    },
    notificationDelivery: {
      update: async ({ data }: any) => {
        Object.assign(pendingRow, data);
        tgUpdates.push(data);
        return pendingRow;
      },
    },
  };
  tgDb.atomic = async <T>(fn: (t: any) => Promise<T>) => fn(tgDb);
  let tgSendCalls = 0;
  const tgService = new TelegramService(
    tgDb,
    { TELEGRAM_MODE: 'webhook', NODE_ENV: 'test' } as any,
    { enabled: true, call: async () => { tgSendCalls++; } } as any,
    { actor: async () => superadminActor } as any,
    {} as any,
    {} as any,
    {} as any,
    rulesService,
  );
  const sentCount = await tgService.flushNotifications(5);
  assert.equal(sentCount, 0);
  assert.equal(tgSendCalls, 0);
  assert.equal(pendingRow.status, 'CANCELLED');
  assert.equal(pendingRow.lastError, 'DISABLED_BY_SUPERADMIN');
});

test('OpenAPI document exposes /superadmin/notification-rules endpoints with SUPERADMIN security and valid schemas', () => {
  const doc = JSON.parse(readFileSync(resolve(__dirname, '../../../docs/openapi.json'), 'utf8'));
  const paths = doc.paths;
  for (const [path, method] of [
    ['/superadmin/notification-rules', 'get'],
    ['/superadmin/notification-rules', 'patch'],
    ['/superadmin/notification-rules/bulk', 'post'],
    ['/superadmin/notification-rules/reset', 'post'],
  ] as const) {
    const op = paths[path]?.[method];
    assert.ok(op, `Missing OpenAPI route ${method.toUpperCase()} ${path}`);
    assert.deepEqual(op['x-roles'], ['SUPERADMIN']);
    if (method === 'get') {
      assert.deepEqual(op.security, [{ cookie: [] }]);
    } else {
      assert.deepEqual(op.security, [{ cookie: [], CSRF: [] }]);
      assert.ok(op.requestBody?.content?.['application/json']?.schema, `Missing requestBody schema on ${method} ${path}`);
    }
  }
});
