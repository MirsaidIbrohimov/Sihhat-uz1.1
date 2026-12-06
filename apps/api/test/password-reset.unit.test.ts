import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { AuthService } from '../src/auth/auth.service';
import { PasswordResetService } from '../src/auth/password-reset.service';
import { formatAdminAlert, isAdminEmailTopic } from '../src/common/admin-alerts';
import { passwordMatches } from '../src/common/crypto';

function createInMemoryDb() {
  const users: any[] = [];
  const memberships: any[] = [];
  const sanatoriums: any[] = [];
  const sessions: any[] = [];
  const passwordResetRequests: any[] = [];
  const outboxEvents: any[] = [];
  const notificationDeliveries: any[] = [];
  const auditLogs: any[] = [];
  const authEvents: any[] = [];

  const matchesStr = (actual: unknown, cond: any) => {
    if (cond === undefined) return true;
    if (typeof cond === 'string') return actual === cond;
    if (cond && typeof cond === 'object') {
      const a = String(actual ?? '');
      if (typeof cond.equals === 'string') {
        return cond.mode === 'insensitive' ? a.toLowerCase() === cond.equals.toLowerCase() : a === cond.equals;
      }
      if (typeof cond.contains === 'string') {
        return cond.mode === 'insensitive'
          ? a.toLowerCase().includes(cond.contains.toLowerCase())
          : a.includes(cond.contains);
      }
      if (cond.not !== undefined) return actual !== cond.not;
      if (Array.isArray(cond.in)) return cond.in.includes(actual);
    }
    return true;
  };

  const matchWhere = (row: any, where: any): boolean => {
    if (!where) return true;
    for (const [key, val] of Object.entries(where)) {
      if (key === 'OR' && Array.isArray(val)) {
        if (!val.some((clause) => matchWhere(row, clause))) return false;
      } else if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (!matchesStr(row[key], val)) return false;
      } else if (val !== undefined) {
        if (row[key] !== val) return false;
      }
    }
    return true;
  };

  const db: any = {
    users,
    memberships,
    sanatoriums,
    sessions,
    passwordResetRequests,
    outboxEvents,
    notificationDeliveries,
    auditLogs,
    authEvents,
    async atomic(fn: (tx: any) => Promise<any>) {
      return fn(db);
    },
    async $queryRaw() {
      return [{ count: 1 }];
    },
    async $executeRaw() {
      return 1;
    },
    user: {
      findFirst: async ({ where }: any) => users.find((u) => matchWhere(u, where)) ?? null,
      findUnique: async ({ where }: any) => users.find((u) => u.id === where.id) ?? null,
      findMany: async ({ where }: any = {}) => users.filter((u) => matchWhere(u, where)),
      update: async ({ where, data }: any) => {
        const u = users.find((x) => x.id === where.id);
        Object.assign(u, data);
        return u;
      },
    },
    membership: {
      findMany: async ({ where }: any = {}) => memberships.filter((m) => matchWhere(m, where)),
    },
    sanatorium: {
      findUnique: async ({ where }: any) => sanatoriums.find((s) => s.id === where.id) ?? null,
      findMany: async ({ where }: any = {}) => sanatoriums.filter((s) => matchWhere(s, where)),
    },
    session: {
      findMany: async ({ where }: any = {}) => sessions.filter((s) => matchWhere(s, where)),
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const s of sessions) {
          if (matchWhere(s, where)) {
            Object.assign(s, data);
            count++;
          }
        }
        return { count };
      },
    },
    passwordResetRequest: {
      create: async ({ data }: any) => {
        const now = new Date();
        const row = {
          id: data.id ?? randomUUID(),
          version: 1,
          createdAt: data.createdAt ?? now,
          updatedAt: data.updatedAt ?? now,
          ...data,
        };
        passwordResetRequests.push(row);
        return row;
      },
      createMany: async ({ data, skipDuplicates }: any) => {
        let count = 0;
        for (const item of data) {
          if (skipDuplicates && passwordResetRequests.some((r) => r.id === item.id)) continue;
          passwordResetRequests.push({ version: 1, ...item });
          count++;
        }
        return { count };
      },
      findUnique: async ({ where }: any) => passwordResetRequests.find((r) => r.id === where.id) ?? null,
      findMany: async ({ where, skip = 0, take = 50 }: any = {}) =>
        passwordResetRequests
          .filter((r) => matchWhere(r, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(skip, skip + take),
      count: async ({ where }: any = {}) => passwordResetRequests.filter((r) => matchWhere(r, where)).length,
      update: async ({ where, data }: any) => {
        const row = passwordResetRequests.find((r) => r.id === where.id);
        const { version, ...rest } = data;
        Object.assign(row, rest, { updatedAt: new Date() });
        if (version?.increment) row.version += version.increment;
        return row;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        const { version, ...rest } = data;
        for (const row of passwordResetRequests) {
          if (matchWhere(row, where)) {
            Object.assign(row, rest, { updatedAt: new Date() });
            if (version?.increment) row.version += version.increment;
            count++;
          }
        }
        return { count };
      },
    },
    outboxEvent: {
      create: async ({ data }: any) => {
        const row = { id: data.id ?? randomUUID(), createdAt: new Date(), ...data };
        outboxEvents.push(row);
        return row;
      },
      findMany: async ({ where }: any = {}) => outboxEvents.filter((e) => matchWhere(e, where)),
    },
    notificationDelivery: {
      createMany: async ({ data }: any) => {
        notificationDeliveries.push(...data);
        return { count: data.length };
      },
    },
    auditLog: {
      create: async ({ data }: any) => {
        const row = { id: randomUUID(), createdAt: new Date(), ...data };
        auditLogs.push(row);
        return row;
      },
      findMany: async ({ where }: any = {}) => auditLogs.filter((a) => matchWhere(a, where)),
    },
    authEvent: {
      create: async ({ data }: any) => {
        authEvents.push({ id: randomUUID(), createdAt: new Date(), ...data });
      },
    },
  };

  return db;
}

test('Partner forgot-password saves PasswordResetRequest, notifies Superadmin immediately, and PasswordResetService resolves/rejects cleanly', async () => {
  const db = createInMemoryDb();
  const adminId = randomUUID();
  const sanId = randomUUID();
  const staffId = randomUUID();

  db.users.push(
    {
      id: adminId,
      publicId: 100001,
      kind: 'SUPERADMIN',
      status: 'ACTIVE',
      name: 'Mirsaid Admin',
      login: 'mirsaid',
      email: 'admin@sihhat.uz',
    },
    {
      id: staffId,
      publicId: 482915,
      kind: 'STAFF',
      status: 'ACTIVE',
      name: 'Olimjon Direktor',
      login: 'olimjon.dir',
      email: 'olimjon@zomin.uz',
      phone: '+998901234567',
      passwordHash: null,
      mustChangePassword: false,
    },
  );
  db.sanatoriums.push({ id: sanId, name: 'Zomin Shifo' });
  db.memberships.push({
    id: randomUUID(),
    userId: staffId,
    sanatoriumId: sanId,
    role: 'DIRECTOR',
    status: 'ACTIVE',
  });
  db.sessions.push({
    id: randomUUID(),
    userId: staffId,
    channel: 'WEB',
    revokedAt: null,
  });

  const sentEmails: any[] = [];
  const mockEmail: any = {
    sendPartnerPasswordResetDone: async (params: any) => {
      sentEmails.push(params);
      return 'SENT';
    },
  };
  const auth = new AuthService(db, { PUBLIC_DEMO_ENABLED: false } as any, {} as any, mockEmail);
  const service = new PasswordResetService(db, auth, mockEmail);

  // 1. Partner submits forgot-password by email (case-insensitive)
  const submitRes = await auth.partnerForgotPassword(
    {
      login: 'OLIMJON@ZOMIN.UZ',
      phone: '+998901234567',
      note: 'Parolni unutdim',
    },
    {
      rateLimitIp: '198.51.100.12',
      ipAddress: '198.51.100.12',
      deviceLabel: 'Chrome · Windows',
    },
  );
  assert.equal(submitRes.success, true);
  assert.equal(db.passwordResetRequests.length, 1);

  const saved = db.passwordResetRequests[0];
  assert.equal(saved.status, 'PENDING');
  assert.equal(saved.userFound, true);
  assert.equal(saved.userId, staffId);
  assert.equal(saved.sanatoriumName, 'Zomin Shifo');
  assert.equal(saved.submittedIp, '198.51.100.12');
  assert.equal(saved.submittedDevice, 'Chrome · Windows');

  // Immediate IN_APP notification created for Superadmin
  const inAppNotif = db.notificationDeliveries.find(
    (n: any) => n.userId === adminId && n.channel === 'IN_APP' && n.payload.topic === 'partner.password_reset_requested',
  );
  assert.ok(inAppNotif);
  assert.equal(inAppNotif.payload.request_id, saved.id);

  // Admin alert points to new superadmin section `password-resets`
  assert.equal(isAdminEmailTopic('partner.password_reset_requested'), true);
  const alert = formatAdminAlert('partner.password_reset_requested', inAppNotif.payload);
  assert.equal(alert.siteSection, 'password-resets');

  // 2. Superadmin lists pending requests
  const adminActor: any = { id: adminId, kind: 'SUPERADMIN', memberships: [] };
  const staffActor: any = { id: staffId, kind: 'STAFF', memberships: [] };

  await assert.rejects(() => service.list(staffActor, {}), (err: any) => err?.status === 403);

  const listed = await service.list(adminActor, { status: 'PENDING', q: '#482915' });
  assert.equal(listed.pending_count, 1);
  assert.equal(listed.data.length, 1);
  assert.equal(listed.data[0].user.login, 'olimjon.dir');

  // 3. Superadmin resolves request with new strong password
  const newPass = 'Zomin-NewPass-2026!';
  const resolved = await service.resolve(
    adminActor,
    saved.id,
    {
      version: 1,
      new_password: newPass,
      confirm_password: newPass,
      must_change_password: true,
      send_email: true,
      reason: 'Telefon orqali tasdiqlandi',
    },
    { ipAddress: '127.0.0.1', deviceLabel: 'Chrome · Windows' },
  );
  assert.equal(resolved.success, true);
  assert.equal(resolved.request.status, 'RESOLVED');
  assert.equal(resolved.email_status, 'SENT');

  // Password hash updated, mustChangePassword enabled, active session revoked
  const updatedStaff = db.users.find((u: any) => u.id === staffId);
  assert.equal(await passwordMatches(newPass, updatedStaff.passwordHash), true);
  assert.equal(updatedStaff.mustChangePassword, true);
  assert.ok(db.sessions[0].revokedAt instanceof Date);

  // Email sent to partner without leaking plaintext password
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].email, 'olimjon@zomin.uz');
  assert.equal(JSON.stringify(sentEmails[0]).includes(newPass), false);

  // 4. Unmatched request -> reject requires reason, rejects cleanly
  await auth.partnerForgotPassword({ login: 'missing.user', note: 'xato' }, '203.0.113.7');
  const unmatched = db.passwordResetRequests.find((r: any) => r.attemptedLogin === 'missing.user');
  assert.equal(unmatched.userFound, false);

  await assert.rejects(
    () => service.resolve(adminActor, unmatched.id, { new_password: newPass, confirm_password: newPass }),
    (err: any) => err?.status === 422 && err?.code === 'TARGET_USER_REQUIRED',
  );

  const rejected = await service.reject(adminActor, unmatched.id, {
    version: unmatched.version,
    reason: 'Hisob bazada topilmadi',
  });
  assert.equal(rejected.request.status, 'REJECTED');
  assert.equal(rejected.request.decisionReason, 'Hisob bazada topilmadi');

  // 5. Legacy outbox backfill is idempotent
  const legacyId = randomUUID();
  db.outboxEvents.push({
    id: legacyId,
    topic: 'partner.password_reset_requested',
    payload: { attempted_login: 'old.request', user_found: false, ip: '198.51.100.99' },
    createdAt: new Date('2026-11-20T10:00:00.000Z'),
  });
  assert.equal(await service.backfillFromOutbox(50), 1);
  assert.equal(await service.backfillFromOutbox(50), 0);
  const backfilled = await service.get(adminActor, legacyId);
  assert.equal(backfilled.attemptedLogin, 'old.request');
  assert.equal(backfilled.status, 'PENDING');
});
