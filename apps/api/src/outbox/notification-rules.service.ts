import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { z } from 'zod';
import { Db, audit, lock, type Tx } from '../common/db';
import { fail, parse } from '../common/errors';
import { requirePlatform, type Actor } from '../auth/permissions';
import {
  NOTIFICATION_RULE_CATALOG,
  NOTIFICATION_RULE_CATEGORIES,
  NOTIFICATION_RULE_MAP,
  type NotificationRuleCategoryId,
  type NotificationRuleChannel,
} from './notification-rules.catalog';

export const ENSURE_NOTIFICATION_RULE_SQL = [
  `CREATE TABLE IF NOT EXISTS "NotificationRule" (
    "topic" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "inAppEnabled" BOOLEAN NOT NULL DEFAULT true,
    "pushEnabled" BOOLEAN NOT NULL DEFAULT true,
    "telegramEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationRule_pkey" PRIMARY KEY ("topic")
  )`,
];

const categoryEnum = z.enum(['bookings', 'finance', 'partners', 'communication', 'security']);

export const notificationRuleUpdateInput = z
  .object({
    topic: z.string().min(2).max(120),
    enabled: z.boolean().optional(),
    in_app_enabled: z.boolean().optional(),
    push_enabled: z.boolean().optional(),
    telegram_enabled: z.boolean().optional(),
    email_enabled: z.boolean().optional(),
  })
  .strict()
  .refine(
    (d) =>
      d.enabled !== undefined ||
      d.in_app_enabled !== undefined ||
      d.push_enabled !== undefined ||
      d.telegram_enabled !== undefined ||
      d.email_enabled !== undefined,
    { message: 'Kamida bitta holat maydonini belgilang' },
  );

export const notificationRuleBulkInput = z
  .object({
    category: categoryEnum.optional(),
    topics: z.array(z.string().min(2).max(120)).min(1).max(100).optional(),
    all: z.boolean().optional(),
    enabled: z.boolean().optional(),
    in_app_enabled: z.boolean().optional(),
    push_enabled: z.boolean().optional(),
    telegram_enabled: z.boolean().optional(),
    email_enabled: z.boolean().optional(),
  })
  .strict()
  .refine(
    (d) => Boolean(d.category) || Boolean(d.topics?.length) || d.all === true,
    { message: 'Bo‘lim (category), holatlar ro‘yxati (topics) yoki barchasi (all: true) tanlanishi kerak' },
  )
  .refine(
    (d) =>
      d.enabled !== undefined ||
      d.in_app_enabled !== undefined ||
      d.push_enabled !== undefined ||
      d.telegram_enabled !== undefined ||
      d.email_enabled !== undefined,
    { message: 'Kamida bitta o‘zgartiriladigan holatni belgilang' },
  );

export const notificationRuleResetInput = z
  .object({
    category: categoryEnum.optional(),
  })
  .strict();

export interface EffectiveNotificationRule {
  topic: string;
  enabled: boolean;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  telegramEnabled: boolean;
  emailEnabled: boolean;
}

type StoredRuleRow = {
  topic: string;
  enabled: boolean;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  telegramEnabled: boolean;
  emailEnabled: boolean;
  updatedBy: string | null;
  updatedAt: Date;
};

@Injectable()
export class NotificationRulesService implements OnModuleInit {
  constructor(@Inject(Db) readonly db: Db) {}

  async onModuleInit() {
    if (typeof (this.db as unknown as { $executeRawUnsafe?: unknown })?.$executeRawUnsafe !== 'function') return;
    for (const stmt of ENSURE_NOTIFICATION_RULE_SQL) {
      await this.db.$executeRawUnsafe(stmt).catch(() => undefined);
    }
  }

  private resolveEffective(topic: string, row?: StoredRuleRow | null): EffectiveNotificationRule {
    const def = NOTIFICATION_RULE_MAP.get(topic);
    const support = def?.supportedChannels ?? { inApp: true, push: true, telegram: true, email: true };
    const enabled = row ? row.enabled : true;
    return {
      topic,
      enabled,
      inAppEnabled: enabled && support.inApp && (row ? row.inAppEnabled : true),
      pushEnabled: enabled && support.push && (row ? row.pushEnabled : true),
      telegramEnabled: enabled && support.telegram && (row ? row.telegramEnabled : true),
      emailEnabled: enabled && support.email && (row ? row.emailEnabled : true),
    };
  }

  async getEffectiveRule(topic: string, tx?: Tx): Promise<EffectiveNotificationRule> {
    const client = (tx ?? this.db) as any;
    if (!client?.notificationRule?.findUnique) {
      return this.resolveEffective(topic, null);
    }
    try {
      const row = (await client.notificationRule.findUnique({ where: { topic } })) as StoredRuleRow | null;
      return this.resolveEffective(topic, row);
    } catch {
      return this.resolveEffective(topic, null);
    }
  }

  async isChannelEnabled(
    topic: string,
    channel: NotificationRuleChannel,
    tx?: Tx,
  ): Promise<boolean> {
    const rule = await this.getEffectiveRule(topic, tx);
    if (!rule.enabled) return false;
    switch (channel) {
      case 'IN_APP':
        return rule.inAppEnabled;
      case 'PUSH':
        return rule.pushEnabled;
      case 'TELEGRAM':
        return rule.telegramEnabled;
      case 'EMAIL':
        return rule.emailEnabled;
      default:
        return rule.enabled;
    }
  }

  private async buildResponse(tx?: Tx) {
    const client = (tx ?? this.db) as any;
    const rows: StoredRuleRow[] = client?.notificationRule?.findMany
      ? await client.notificationRule.findMany()
      : [];
    const byTopic = new Map(rows.map((r) => [r.topic, r]));

    const updaterIds = [...new Set(rows.map((r) => r.updatedBy).filter(Boolean))] as string[];
    const updaters: Array<{ id: string; name: string }> =
      updaterIds.length && client?.user?.findMany
        ? await client.user.findMany({
            where: { id: { in: updaterIds } },
            select: { id: true, name: true },
          })
        : [];
    const updaterMap = new Map(updaters.map((u) => [u.id, u.name]));

    let enabledCount = 0;
    let customizedCount = 0;
    const channelStats = {
      in_app: { enabled: 0, supported: 0 },
      push: { enabled: 0, supported: 0 },
      telegram: { enabled: 0, supported: 0 },
      email: { enabled: 0, supported: 0 },
    };

    const rules = NOTIFICATION_RULE_CATALOG.map((def) => {
      const row = byTopic.get(def.topic);
      const enabled = row ? row.enabled : true;
      const inAppStored = row ? row.inAppEnabled : true;
      const pushStored = row ? row.pushEnabled : true;
      const telegramStored = row ? row.telegramEnabled : true;
      const emailStored = row ? row.emailEnabled : true;

      const inAppEnabled = def.supportedChannels.inApp ? inAppStored : false;
      const pushEnabled = def.supportedChannels.push ? pushStored : false;
      const telegramEnabled = def.supportedChannels.telegram ? telegramStored : false;
      const emailEnabled = def.supportedChannels.email ? emailStored : false;

      const customized =
        !enabled ||
        (def.supportedChannels.inApp && !inAppEnabled) ||
        (def.supportedChannels.push && !pushEnabled) ||
        (def.supportedChannels.telegram && !telegramEnabled) ||
        (def.supportedChannels.email && !emailEnabled);

      if (enabled) enabledCount++;
      if (customized) customizedCount++;

      if (def.supportedChannels.inApp) {
        channelStats.in_app.supported++;
        if (enabled && inAppEnabled) channelStats.in_app.enabled++;
      }
      if (def.supportedChannels.push) {
        channelStats.push.supported++;
        if (enabled && pushEnabled) channelStats.push.enabled++;
      }
      if (def.supportedChannels.telegram) {
        channelStats.telegram.supported++;
        if (enabled && telegramEnabled) channelStats.telegram.enabled++;
      }
      if (def.supportedChannels.email) {
        channelStats.email.supported++;
        if (enabled && emailEnabled) channelStats.email.enabled++;
      }

      return {
        topic: def.topic,
        category: def.category,
        title: def.title,
        trigger: def.trigger,
        audience: def.audience,
        severity: def.severity,
        supported_channels: {
          in_app: def.supportedChannels.inApp,
          push: def.supportedChannels.push,
          telegram: def.supportedChannels.telegram,
          email: def.supportedChannels.email,
        },
        enabled,
        in_app_enabled: inAppEnabled,
        push_enabled: pushEnabled,
        telegram_enabled: telegramEnabled,
        email_enabled: emailEnabled,
        customized,
        updated_at: row?.updatedAt ? row.updatedAt.toISOString() : null,
        updated_by: row?.updatedBy ?? null,
        updated_by_name: row?.updatedBy ? updaterMap.get(row.updatedBy) ?? null : null,
      };
    });

    const categories = NOTIFICATION_RULE_CATEGORIES.map((cat) => {
      const catRules = rules.filter((r) => r.category === cat.id);
      return {
        ...cat,
        total: catRules.length,
        enabled_count: catRules.filter((r) => r.enabled).length,
        disabled_count: catRules.filter((r) => !r.enabled).length,
      };
    });

    return {
      categories,
      summary: {
        total: rules.length,
        enabled_count: enabledCount,
        disabled_count: rules.length - enabledCount,
        customized_count: customizedCount,
        channels: channelStats,
      },
      rules,
      note: 'Tizimga kirish va xavfsizlik tasdiqlash OTP kodlari (Email/SMS) foydalanuvchilar kirishini bloklamaslik uchun doimo faol qoladi.',
    };
  }

  async list(actor: Actor) {
    requirePlatform(actor, 'announcements.broadcast');
    return this.buildResponse();
  }

  async update(actor: Actor, body: unknown) {
    requirePlatform(actor, 'announcements.broadcast');
    const i = parse(notificationRuleUpdateInput, body);
    const def = NOTIFICATION_RULE_MAP.get(i.topic);
    if (!def) {
      fail('NOT_FOUND', `«${i.topic}» nomli bildirishnoma holati topilmadi`, 404);
    }

    return this.db.atomic(async (tx) => {
      await lock(tx, `notification-rule:${def.topic}`);
      const existing = await tx.notificationRule.findUnique({ where: { topic: def.topic } });
      const before = {
        enabled: existing ? existing.enabled : true,
        in_app_enabled: def.supportedChannels.inApp ? (existing ? existing.inAppEnabled : true) : false,
        push_enabled: def.supportedChannels.push ? (existing ? existing.pushEnabled : true) : false,
        telegram_enabled: def.supportedChannels.telegram ? (existing ? existing.telegramEnabled : true) : false,
        email_enabled: def.supportedChannels.email ? (existing ? existing.emailEnabled : true) : false,
      };

      const nextEnabled = i.enabled ?? before.enabled;
      const nextInApp = def.supportedChannels.inApp
        ? (i.in_app_enabled ?? (existing ? existing.inAppEnabled : true))
        : false;
      const nextPush = def.supportedChannels.push
        ? (i.push_enabled ?? (existing ? existing.pushEnabled : true))
        : false;
      const nextTelegram = def.supportedChannels.telegram
        ? (i.telegram_enabled ?? (existing ? existing.telegramEnabled : true))
        : false;
      const nextEmail = def.supportedChannels.email
        ? (i.email_enabled ?? (existing ? existing.emailEnabled : true))
        : false;

      await tx.notificationRule.upsert({
        where: { topic: def.topic },
        create: {
          topic: def.topic,
          enabled: nextEnabled,
          inAppEnabled: def.supportedChannels.inApp ? nextInApp : true,
          pushEnabled: def.supportedChannels.push ? nextPush : true,
          telegramEnabled: def.supportedChannels.telegram ? nextTelegram : true,
          emailEnabled: def.supportedChannels.email ? nextEmail : true,
          updatedBy: actor.id,
        },
        update: {
          enabled: nextEnabled,
          inAppEnabled: def.supportedChannels.inApp ? nextInApp : true,
          pushEnabled: def.supportedChannels.push ? nextPush : true,
          telegramEnabled: def.supportedChannels.telegram ? nextTelegram : true,
          emailEnabled: def.supportedChannels.email ? nextEmail : true,
          updatedBy: actor.id,
        },
      });

      const after = {
        topic: def.topic,
        title: def.title,
        enabled: nextEnabled,
        in_app_enabled: nextInApp,
        push_enabled: nextPush,
        telegram_enabled: nextTelegram,
        email_enabled: nextEmail,
      };
      await audit(tx, actor.id, 'notification_rule.updated', def.topic, undefined, before, after);
      return this.buildResponse(tx);
    });
  }

  async bulkUpdate(actor: Actor, body: unknown) {
    requirePlatform(actor, 'announcements.broadcast');
    const i = parse(notificationRuleBulkInput, body);

    let targets = [...NOTIFICATION_RULE_CATALOG];
    if (i.topics?.length) {
      const unknown = i.topics.find((t) => !NOTIFICATION_RULE_MAP.has(t));
      if (unknown) {
        fail('NOT_FOUND', `«${unknown}» nomli bildirishnoma holati topilmadi`, 404);
      }
      const topicSet = new Set(i.topics);
      targets = targets.filter((d) => topicSet.has(d.topic));
    } else if (i.category) {
      targets = targets.filter((d) => d.category === (i.category as NotificationRuleCategoryId));
    }

    return this.db.atomic(async (tx) => {
      await lock(tx, 'notification-rules:bulk');
      const existingRows = await tx.notificationRule.findMany({
        where: { topic: { in: targets.map((t) => t.topic) } },
      });
      const byTopic = new Map(existingRows.map((r) => [r.topic, r]));

      for (const def of targets) {
        const prev = byTopic.get(def.topic);
        const nextEnabled = i.enabled ?? (prev ? prev.enabled : true);
        const nextInApp = def.supportedChannels.inApp
          ? (i.in_app_enabled ?? (prev ? prev.inAppEnabled : true))
          : true;
        const nextPush = def.supportedChannels.push
          ? (i.push_enabled ?? (prev ? prev.pushEnabled : true))
          : true;
        const nextTelegram = def.supportedChannels.telegram
          ? (i.telegram_enabled ?? (prev ? prev.telegramEnabled : true))
          : true;
        const nextEmail = def.supportedChannels.email
          ? (i.email_enabled ?? (prev ? prev.emailEnabled : true))
          : true;

        await tx.notificationRule.upsert({
          where: { topic: def.topic },
          create: {
            topic: def.topic,
            enabled: nextEnabled,
            inAppEnabled: nextInApp,
            pushEnabled: nextPush,
            telegramEnabled: nextTelegram,
            emailEnabled: nextEmail,
            updatedBy: actor.id,
          },
          update: {
            enabled: nextEnabled,
            inAppEnabled: nextInApp,
            pushEnabled: nextPush,
            telegramEnabled: nextTelegram,
            emailEnabled: nextEmail,
            updatedBy: actor.id,
          },
        });
      }

      await audit(tx, actor.id, 'notification_rule.bulk_updated', i.category ?? 'all', undefined, undefined, {
        category: i.category ?? null,
        count: targets.length,
        enabled: i.enabled,
        in_app_enabled: i.in_app_enabled,
        push_enabled: i.push_enabled,
        telegram_enabled: i.telegram_enabled,
        email_enabled: i.email_enabled,
      });

      return this.buildResponse(tx);
    });
  }

  async reset(actor: Actor, body: unknown) {
    requirePlatform(actor, 'announcements.broadcast');
    const i = parse(notificationRuleResetInput, body ?? {});

    return this.db.atomic(async (tx) => {
      await lock(tx, 'notification-rules:bulk');
      if (i.category) {
        const topics = NOTIFICATION_RULE_CATALOG.filter((d) => d.category === i.category).map((d) => d.topic);
        await tx.notificationRule.deleteMany({ where: { topic: { in: topics } } });
      } else {
        await tx.notificationRule.deleteMany({});
      }

      await audit(tx, actor.id, 'notification_rule.reset', i.category ?? 'all', undefined, undefined, {
        category: i.category ?? 'all',
      });

      return this.buildResponse(tx);
    });
  }
}
