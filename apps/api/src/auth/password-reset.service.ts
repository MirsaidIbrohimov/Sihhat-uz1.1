import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { z } from 'zod';
import { Db, audit, emit, lock } from '../common/db';
import { fail, parse, uuid, version, reason, pageQuery, paged } from '../common/errors';
import { passwordHash } from '../common/crypto';
import { normalizeIp } from '../common/request-meta';
import { AuthService, passwordSchema, type AuthRequestMeta } from './auth.service';
import { EmailService } from './email';
import { Actor, requirePlatform } from './permissions';

export const passwordResetResolveInput = z
  .object({
    version: version.optional(),
    new_password: passwordSchema,
    confirm_password: z.string().max(128),
    user_id: uuid.optional(),
    must_change_password: z.boolean().optional(),
    send_email: z.boolean().optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((v) => v.new_password === v.confirm_password, {
    message: 'Yangi parollar bir xil bo‘lsin',
    path: ['confirm_password'],
  });

export const passwordResetRejectInput = z
  .object({
    version: version.optional(),
    reason,
  })
  .strict();

@Injectable()
export class PasswordResetService implements OnModuleInit {
  constructor(
    @Inject(Db) readonly db: Db,
    @Inject(AuthService) readonly auth: AuthService,
    @Inject(EmailService) readonly email: EmailService,
  ) {}

  async onModuleInit() {
    await this.backfillFromOutbox(200);
  }

  /**
   * Backfills legacy `partner.password_reset_requested` outbox events that were
   * emitted before the dedicated `PasswordResetRequest` table existed.
   * Safe and idempotent: uses `event.id` as the primary key and skips duplicates.
   */
  async backfillFromOutbox(limit = 200): Promise<number> {
    if (
      typeof (this.db as any)?.outboxEvent?.findMany !== 'function' ||
      typeof (this.db as any)?.passwordResetRequest?.createMany !== 'function'
    ) {
      return 0;
    }
    try {
      const events = await this.db.outboxEvent.findMany({
        where: { topic: 'partner.password_reset_requested' },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: { id: true, payload: true, createdAt: true },
      });
      if (!events.length) return 0;

      const legacyEvents = events.filter((ev) => {
        const p = (ev.payload ?? {}) as Record<string, any>;
        return typeof p.request_id !== 'string' || !p.request_id;
      });
      if (!legacyEvents.length) return 0;

      const userIds = [
        ...new Set(
          legacyEvents
            .map((ev) => ((ev.payload ?? {}) as Record<string, any>).user_id)
            .filter((uid): uid is string => typeof uid === 'string' && uid.length > 0),
        ),
      ];

      const [users, memberships, resets] = await Promise.all([
        userIds.length
          ? this.db.user.findMany({
              where: { id: { in: userIds } },
              select: { id: true, publicId: true, name: true, login: true, email: true, phone: true },
            })
          : [],
        userIds.length
          ? this.db.membership.findMany({
              where: { userId: { in: userIds } },
              orderBy: [{ createdAt: 'asc' }],
              select: { userId: true, role: true, sanatoriumId: true, status: true },
            })
          : [],
        userIds.length
          ? this.db.auditLog.findMany({
              where: { action: 'staff.password_reset', entityId: { in: userIds } },
              orderBy: { createdAt: 'desc' },
              select: { entityId: true, actorId: true, createdAt: true },
            })
          : [],
      ]);

      const userMap = new Map(users.map((u) => [u.id, u]));
      const memMap = new Map<string, (typeof memberships)[number]>();
      for (const m of memberships) {
        const prev = memMap.get(m.userId);
        if (!prev || (prev.status !== 'ACTIVE' && m.status === 'ACTIVE')) {
          memMap.set(m.userId, m);
        }
      }
      const sanIds = [...new Set([...memMap.values()].map((m) => m.sanatoriumId))];
      const sans = sanIds.length
        ? await this.db.sanatorium.findMany({
            where: { id: { in: sanIds } },
            select: { id: true, name: true },
          })
        : [];
      const sanMap = new Map(sans.map((s) => [s.id, s.name]));

      const rows = legacyEvents.map((ev) => {
        const p = (ev.payload ?? {}) as Record<string, any>;
        const uid = typeof p.user_id === 'string' && p.user_id ? p.user_id : null;
        const user = uid ? userMap.get(uid) : undefined;
        const mem = uid ? memMap.get(uid) : undefined;
        const resetAfter = uid
          ? resets.find((r) => r.entityId === uid && r.createdAt > ev.createdAt)
          : undefined;
        const attemptedLogin = String(p.attempted_login || user?.login || 'noma’lum').trim().toLowerCase();
        const userEmail = user?.email ?? (user?.login?.includes('@') ? user.login : null);
        return {
          id: ev.id,
          status: resetAfter ? 'RESOLVED' : 'PENDING',
          attemptedLogin,
          contactPhone: typeof p.contact_phone === 'string' && p.contact_phone.trim() ? p.contact_phone.trim() : null,
          note: typeof p.note === 'string' && p.note.trim() ? p.note.trim() : null,
          userFound: Boolean(p.user_found || user),
          userId: user?.id ?? uid,
          userPublicId: user?.publicId ?? null,
          userName: user?.name ?? (typeof p.user_name === 'string' ? p.user_name : null),
          userLogin: user?.login ?? null,
          userEmail,
          userPhone: user?.phone ?? (typeof p.user_phone === 'string' ? p.user_phone : null),
          userRole: mem?.role ?? null,
          sanatoriumId: mem?.sanatoriumId ?? null,
          sanatoriumName:
            (mem ? sanMap.get(mem.sanatoriumId) : undefined) ??
            (typeof p.sanatorium_name === 'string' ? p.sanatorium_name : null),
          submittedIp: typeof p.ip === 'string' ? normalizeIp(p.ip) : null,
          submittedDevice: typeof p.device === 'string' ? p.device : null,
          reviewedBy: resetAfter?.actorId ?? null,
          reviewedAt: resetAfter?.createdAt ?? null,
          decisionReason: resetAfter ? 'Avvalroq parol tiklangan' : null,
          createdAt: ev.createdAt,
          updatedAt: resetAfter?.createdAt ?? ev.createdAt,
        };
      });

      const created = await this.db.passwordResetRequest.createMany({
        data: rows,
        skipDuplicates: true,
      });
      return created.count;
    } catch {
      return 0;
    }
  }

  private async enrichRows(rows: any[]) {
    if (!rows.length) return [];
    const userIds = [
      ...new Set(
        rows
          .flatMap((r) => [r.userId, r.reviewedBy])
          .filter((id): id is string => typeof id === 'string' && id.length > 0),
      ),
    ];
    const users = userIds.length
      ? await this.db.user.findMany({
          where: { id: { in: userIds } },
          select: {
            id: true,
            publicId: true,
            name: true,
            login: true,
            email: true,
            phone: true,
            status: true,
            kind: true,
            avatarUrl: true,
            mustChangePassword: true,
          },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));
    return rows.map((r) => {
      const targetUser = r.userId ? userMap.get(r.userId) ?? null : null;
      const reviewer = r.reviewedBy ? userMap.get(r.reviewedBy) ?? null : null;
      return {
        ...r,
        user: targetUser
          ? {
              id: targetUser.id,
              publicId: targetUser.publicId,
              name: targetUser.name,
              login: targetUser.login,
              email: targetUser.email ?? (targetUser.login?.includes('@') ? targetUser.login : null),
              phone: targetUser.phone,
              status: targetUser.status,
              avatarUrl: targetUser.avatarUrl,
              mustChangePassword: targetUser.mustChangePassword,
            }
          : null,
        reviewer: reviewer
          ? {
              id: reviewer.id,
              publicId: reviewer.publicId,
              name: reviewer.name,
              login: reviewer.login,
            }
          : null,
      };
    });
  }

  async list(actor: Actor, query: unknown) {
    requirePlatform(actor, 'staff.reset');
    const i = parse(
      pageQuery
        .extend({
          status: z.enum(['PENDING', 'RESOLVED', 'REJECTED']).optional(),
          q: z.string().trim().max(120).optional(),
        })
        .strict(),
      query,
    );

    const where: Record<string, any> = {
      ...(i.status ? { status: i.status } : {}),
    };
    if (i.q) {
      const trimmed = i.q.trim();
      const digitsOnly = trimmed.replace(/[\s()-]/g, '');
      const idMatch = /^#?(\d{5,8})$/.exec(trimmed);
      const orClauses: Record<string, any>[] = [
        { attemptedLogin: { contains: trimmed, mode: 'insensitive' } },
        { userName: { contains: trimmed, mode: 'insensitive' } },
        { userLogin: { contains: trimmed, mode: 'insensitive' } },
        { userEmail: { contains: trimmed, mode: 'insensitive' } },
        { sanatoriumName: { contains: trimmed, mode: 'insensitive' } },
        { note: { contains: trimmed, mode: 'insensitive' } },
      ];
      if (digitsOnly) {
        orClauses.push(
          { contactPhone: { contains: digitsOnly } },
          { userPhone: { contains: digitsOnly } },
        );
      }
      if (idMatch) {
        orClauses.push({ userPublicId: Number(idMatch[1]) });
      }
      where.OR = orClauses;
    }

    const [rows, total, pendingCount, resolvedCount, rejectedCount] = await Promise.all([
      this.db.passwordResetRequest.findMany({
        where,
        skip: (i.page - 1) * i.limit,
        take: i.limit,
        orderBy: [{ createdAt: 'desc' }],
      }),
      this.db.passwordResetRequest.count({ where }),
      this.db.passwordResetRequest.count({ where: { status: 'PENDING' } }),
      this.db.passwordResetRequest.count({ where: { status: 'RESOLVED' } }),
      this.db.passwordResetRequest.count({ where: { status: 'REJECTED' } }),
    ]);

    const enriched = await this.enrichRows(rows);

    return {
      ...paged(enriched, total, i.page, i.limit),
      pending_count: pendingCount,
      resolved_count: resolvedCount,
      rejected_count: rejectedCount,
    };
  }

  async get(actor: Actor, id: string) {
    requirePlatform(actor, 'staff.reset');
    parse(uuid, id);
    const row = await this.db.passwordResetRequest.findUnique({ where: { id } });
    if (!row) fail('NOT_FOUND', 'Parol tiklash arizasi topilmadi', 404);
    const [enriched] = await this.enrichRows([row]);
    return enriched;
  }

  async resolve(actor: Actor, id: string, body: unknown, meta?: AuthRequestMeta) {
    requirePlatform(actor, 'staff.reset');
    parse(uuid, id);
    const input = parse(passwordResetResolveInput, body);
    const encoded = await passwordHash(input.new_password);
    const auditIp = normalizeIp(meta?.ipAddress ?? meta?.rateLimitIp ?? 'unknown');
    const deviceLabel = meta?.deviceLabel || 'Superadmin paneli';

    const outcome = await this.db.atomic(async (tx) => {
      await lock(tx, `password-reset:${id}`);
      const req = await tx.passwordResetRequest.findUnique({ where: { id } });
      if (!req) fail('NOT_FOUND', 'Parol tiklash arizasi topilmadi', 404);
      if (req.status !== 'PENDING' || (input.version !== undefined && req.version !== input.version)) {
        fail('VERSION_CONFLICT', 'Ariza holati allaqachon o‘zgargan');
      }

      const targetUserId = input.user_id ?? req.userId;
      if (!targetUserId) {
        fail(
          'TARGET_USER_REQUIRED',
          'Ushbu login bazadan topilmadi. Parolni tiklash uchun tegishli xodim hisobini tanlang yoki arizani rad eting',
          422,
        );
      }

      await lock(tx, `user:${targetUserId}`);
      const user = await tx.user.findUnique({ where: { id: targetUserId } });
      if (!user || user.kind !== 'STAFF') {
        fail('NOT_FOUND', 'Xodim hisobi topilmadi', 404);
      }

      const memberships = await tx.membership.findMany({
        where: { userId: user.id },
        orderBy: [{ createdAt: 'asc' }],
        select: { sanatoriumId: true, role: true, status: true },
      });
      const primaryMembership = memberships.find((m) => m.status === 'ACTIVE') ?? memberships[0] ?? null;
      const sanatoriumId = primaryMembership?.sanatoriumId ?? req.sanatoriumId ?? null;
      let sanatoriumName = req.sanatoriumName ?? null;
      if (sanatoriumId) {
        const san = await tx.sanatorium.findUnique({
          where: { id: sanatoriumId },
          select: { name: true },
        });
        if (san?.name) sanatoriumName = san.name;
      }

      const now = new Date();
      const mustChange = Boolean(input.must_change_password);
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: encoded,
          mustChangePassword: mustChange,
        },
      });

      const activeSessions = await tx.session.findMany({
        where: { userId: user.id, revokedAt: null },
        select: { id: true, channel: true },
      });
      if (activeSessions.length) {
        await tx.session.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: now },
        });
        const resolvedEmail = user.email ?? (user.login?.includes('@') ? user.login : null);
        await this.auth.recordAuthEvent(tx, {
          userId: user.id,
          sessionId: activeSessions[0]?.id ?? null,
          eventType: 'SESSION_REVOKED',
          channel: 'WEB',
          authMethod: 'PASSWORD_RESET',
          ipAddress: auditIp,
          deviceLabel,
          userAgent: meta?.userAgent ?? null,
          userKind: user.kind,
          userName: user.name,
          userLogin: user.login,
          userEmail: resolvedEmail,
          sanatoriumId,
        });
      }

      const cleanReason = input.reason?.trim() || null;
      const targetEmail = user.email ?? (user.login?.includes('@') ? user.login : null);

      const updatedReq = await tx.passwordResetRequest.update({
        where: { id: req.id },
        data: {
          status: 'RESOLVED',
          userFound: true,
          userId: user.id,
          userPublicId: user.publicId ?? req.userPublicId,
          userName: user.name,
          userLogin: user.login,
          userEmail: targetEmail,
          userPhone: user.phone,
          userRole: primaryMembership?.role ?? req.userRole,
          sanatoriumId,
          sanatoriumName,
          reviewedBy: actor.id,
          reviewedAt: now,
          decisionReason: cleanReason,
          version: { increment: 1 },
        },
      });

      await tx.passwordResetRequest.updateMany({
        where: {
          userId: user.id,
          status: 'PENDING',
          id: { not: req.id },
        },
        data: {
          status: 'RESOLVED',
          reviewedBy: actor.id,
          reviewedAt: now,
          decisionReason: cleanReason || 'Ushbu xodim paroli boshqa ariza orqali tiklandi',
          version: { increment: 1 },
        },
      });

      const notifyPayload = {
        recipient_ids: [user.id],
        request_id: req.id,
        sanatorium_id: sanatoriumId,
        sanatorium_name: sanatoriumName,
        username: user.login,
        must_change_password: mustChange,
      };
      const ev = await emit(tx, 'partner.password_reset_resolved', notifyPayload);
      if (ev?.id && (tx as any).notificationDelivery?.createMany) {
        await (tx as any).notificationDelivery.createMany({
          data: [
            {
              eventId: ev.id,
              userId: user.id,
              channel: 'IN_APP',
              status: 'SENT',
              sentAt: now,
              payload: { topic: 'partner.password_reset_resolved', ...notifyPayload },
            },
          ],
          skipDuplicates: true,
        });
      }

      await audit(tx, actor.id, 'staff.password_reset', user.id, sanatoriumId ?? undefined, undefined, {
        request_id: req.id,
        must_change_password: mustChange,
      });
      await audit(
        tx,
        actor.id,
        'partner.password_reset_resolved',
        req.id,
        sanatoriumId ?? undefined,
        { status: 'PENDING' },
        {
          status: 'RESOLVED',
          userId: user.id,
          user_name: user.name,
          user_login: user.login,
          sanatorium_name: sanatoriumName,
          must_change_password: mustChange,
          reason: cleanReason,
        },
      );

      return {
        request: updatedReq,
        user: updatedUser,
        targetEmail,
        sanatoriumName,
        mustChange,
      };
    });

    let emailStatus: 'SENT' | 'SKIPPED' | 'FAILED' = 'SKIPPED';
    if (input.send_email !== false && outcome.targetEmail) {
      emailStatus = await this.email.sendPartnerPasswordResetDone({
        id: outcome.request.id,
        email: outcome.targetEmail,
        name: outcome.user.name,
        login: outcome.user.login ?? outcome.request.attemptedLogin,
        sanatoriumName: outcome.sanatoriumName,
        mustChangePassword: outcome.mustChange,
      });
    }

    const [enriched] = await this.enrichRows([outcome.request]);

    return {
      success: true,
      request: enriched,
      user: this.auth.publicUser(outcome.user),
      email_status: emailStatus,
    };
  }

  async reject(actor: Actor, id: string, body: unknown) {
    requirePlatform(actor, 'staff.reset');
    parse(uuid, id);
    const input = parse(passwordResetRejectInput, body);

    const updated = await this.db.atomic(async (tx) => {
      await lock(tx, `password-reset:${id}`);
      const req = await tx.passwordResetRequest.findUnique({ where: { id } });
      if (!req) fail('NOT_FOUND', 'Parol tiklash arizasi topilmadi', 404);
      if (req.status !== 'PENDING' || (input.version !== undefined && req.version !== input.version)) {
        fail('VERSION_CONFLICT', 'Ariza holati allaqachon o‘zgargan');
      }

      const next = await tx.passwordResetRequest.update({
        where: { id: req.id },
        data: {
          status: 'REJECTED',
          reviewedBy: actor.id,
          reviewedAt: new Date(),
          decisionReason: input.reason,
          version: { increment: 1 },
        },
      });

      await audit(
        tx,
        actor.id,
        'partner.password_reset_rejected',
        req.id,
        req.sanatoriumId ?? undefined,
        { status: 'PENDING' },
        {
          status: 'REJECTED',
          attempted_login: req.attemptedLogin,
          user_name: req.userName,
          sanatorium_name: req.sanatoriumName,
          reason: input.reason,
        },
      );

      return next;
    });

    const [enriched] = await this.enrichRows([updated]);

    return {
      success: true,
      request: enriched,
    };
  }
}
