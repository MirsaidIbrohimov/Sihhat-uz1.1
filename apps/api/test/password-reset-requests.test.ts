import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setup, Client, testPassword } from './helpers';
import { EmailService } from '../src/auth/email';
import { OutboxService } from '../src/outbox/outbox.service';
import { PasswordResetService } from '../src/auth/password-reset.service';
import { formatAdminAlert } from '../src/common/admin-alerts';

let ctx: Awaited<ReturnType<typeof setup>>;

before(async () => {
  ctx = await setup();
});

after(async () => {
  await ctx?.app.close();
});

test('Password reset requests: submit (login & email) -> immediate IN_APP + superadmin queue -> resolve -> session revoked + new login works + email sent without plaintext password', async () => {
  const emailSvc = ctx.app.get(EmailService);
  const outbox = ctx.app.get(OutboxService);
  emailSvc.sentAlerts.length = 0;
  emailSvc.sentPasswordResetEmails.length = 0;

  // Give superadmin an email for admin alert verification
  const adminProfile = await ctx.admin.call('/auth/profile', 'PATCH', {
    email: 'superadmin.reset-alerts@example.com',
  });
  assert.equal(adminProfile.status, 200);

  // Create sanatorium + director with email
  const sanRes = await ctx.admin.call('/superadmin/sanatoriums', 'POST', { name: 'Zomin Shifo Sanatoriyasi' });
  assert.equal(sanRes.status, 201);

  const dirRes = await ctx.admin.call('/superadmin/director-assignments', 'POST', {
    sanatorium_id: sanRes.body.id,
    name: 'Olimjon Direktor',
    login: 'olimjon.dir',
    email: 'olimjon@zomin-shifo.uz',
    phone: '+998901234567',
    temporary_password: testPassword,
  });
  assert.equal(dirRes.status, 201, JSON.stringify(dirRes.body));

  // Director logs in and changes initial password so they have an active session
  const partner = new Client(ctx.base);
  const login1 = await partner.call('/auth/staff/login', 'POST', {
    login: 'olimjon.dir',
    password: testPassword,
  });
  assert.equal(login1.status, 201);
  const initialPassword = 'Director-Initial-2026!';
  const chg = await partner.call('/auth/change-password', 'POST', {
    current_password: testPassword,
    new_password: initialPassword,
  });
  assert.equal(chg.status, 201);

  // Staff cannot access superadmin password-resets queue
  const staffForbidden = await partner.call('/superadmin/password-resets');
  assert.equal(staffForbidden.status, 403);

  // 1. Partner submits forgot-password by EMAIL (case-insensitive)
  const anon = new Client(ctx.base);
  const forgot1 = await anon.call(
    '/auth/partner-forgot-password',
    'POST',
    {
      login: 'OLIMJON@ZOMIN-SHIFO.UZ',
      phone: '+998901234567',
      note: 'Telefonim almashdi, parolni unutdim',
    },
    {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
      'X-Real-IP': '198.51.100.42',
    },
  );
  assert.equal(forgot1.status, 201, JSON.stringify(forgot1.body));
  assert.equal(forgot1.body.success, true);

  // 2. Superadmin IMMEDIATELY sees IN_APP notification (even before outbox.tick)
  const immediateNotifs = await ctx.admin.call('/notifications');
  assert.equal(immediateNotifs.status, 200);
  const resetNotif = immediateNotifs.body.find(
    (n: any) => n.payload?.topic === 'partner.password_reset_requested' && n.payload?.attempted_login === 'olimjon@zomin-shifo.uz',
  );
  assert.ok(resetNotif, 'Superadmin must receive immediate IN_APP notification for password reset request');
  assert.ok(resetNotif.payload.request_id, 'Notification payload must include request_id');

  // Also submit a duplicate request by username for the same director to verify auto-resolution of duplicates
  const forgotDup = await anon.call('/auth/partner-forgot-password', 'POST', {
    login: 'olimjon.dir',
    note: 'Ikkinchi marta yubordim',
  });
  assert.equal(forgotDup.status, 201);

  // Outbox tick delivers Email alert and links to password-resets section
  await outbox.tick();
  const alertEmail = emailSvc.sentAlerts.find((a) => a.topic === 'partner.password_reset_requested');
  assert.ok(alertEmail, 'Superadmin email alert must be sent');
  assert.equal(alertEmail.to, 'superadmin.reset-alerts@example.com');
  assert.match(alertEmail.text, /Zomin Shifo Sanatoriyasi/);
  const formatted = formatAdminAlert('partner.password_reset_requested', {
    attempted_login: 'olimjon.dir',
    sanatorium_name: 'Zomin Shifo Sanatoriyasi',
    ip: '198.51.100.42',
    device: 'Chrome · Windows',
  });
  assert.equal(formatted.siteSection, 'password-resets');

  // 3. Superadmin lists pending password resets
  const listRes = await ctx.admin.call('/superadmin/password-resets?status=PENDING');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.pending_count, 2);
  assert.equal(listRes.body.data.length, 2);

  const emailReq = listRes.body.data.find((r: any) => r.attemptedLogin === 'olimjon@zomin-shifo.uz');
  assert.ok(emailReq);
  assert.equal(emailReq.userFound, true);
  assert.equal(emailReq.userLogin, 'olimjon.dir');
  assert.equal(emailReq.userEmail, 'olimjon@zomin-shifo.uz');
  assert.equal(emailReq.sanatoriumName, 'Zomin Shifo Sanatoriyasi');
  assert.equal(emailReq.submittedIp, '198.51.100.42');
  assert.match(emailReq.submittedDevice, /Chrome · Windows/);
  assert.equal(emailReq.user?.login, 'olimjon.dir');

  // Search by sanatorium name and publicId
  const searchBySan = await ctx.admin.call('/superadmin/password-resets?q=Zomin');
  assert.equal(searchBySan.status, 200);
  assert.equal(searchBySan.body.total, 2);

  const detailRes = await ctx.admin.call(`/superadmin/password-resets/${emailReq.id}`);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.body.id, emailReq.id);

  // 4. Superadmin resolves the request with a new password
  const newPassword = 'Reset-Strong-2026!';
  const resolveRes = await ctx.admin.call(`/superadmin/password-resets/${emailReq.id}/resolve`, 'POST', {
    version: emailReq.version,
    new_password: newPassword,
    confirm_password: newPassword,
    must_change_password: false,
    send_email: true,
    reason: 'Telefon orqali tasdiqlandi',
  });
  assert.equal(resolveRes.status, 201, JSON.stringify(resolveRes.body));
  assert.equal(resolveRes.body.success, true);
  assert.equal(resolveRes.body.request.status, 'RESOLVED');
  assert.equal(resolveRes.body.email_status, 'SENT');

  // Email was sent to partner WITHOUT exposing the plaintext password
  const partnerMail = emailSvc.sentPasswordResetEmails.find((m) => m.id === emailReq.id);
  assert.ok(partnerMail, 'Partner must receive password reset confirmation email');
  assert.equal(partnerMail.to, 'olimjon@zomin-shifo.uz');
  assert.equal(partnerMail.text.includes(newPassword), false, 'Plaintext password must NEVER be sent in email');

  // Pending count is now 0 (duplicate pending request for same user was auto-resolved)
  const afterList = await ctx.admin.call('/superadmin/password-resets?status=PENDING');
  assert.equal(afterList.body.pending_count, 0);
  assert.equal(afterList.body.resolved_count, 2);

  // Re-resolving returns 409 VERSION_CONFLICT
  const conflictRes = await ctx.admin.call(`/superadmin/password-resets/${emailReq.id}/resolve`, 'POST', {
    new_password: newPassword,
    confirm_password: newPassword,
  });
  assert.equal(conflictRes.status, 409);

  // Director's old session was revoked
  const oldSessionCheck = await partner.call('/auth/me');
  assert.equal(oldSessionCheck.status, 401);

  // Director can log in with the new password (and NOT the old one)
  const badLogin = await anon.call('/auth/staff/login', 'POST', {
    login: 'olimjon.dir',
    password: initialPassword,
  });
  assert.equal(badLogin.status, 401);

  const freshPartner = new Client(ctx.base);
  const goodLogin = await freshPartner.call('/auth/staff/login', 'POST', {
    login: 'olimjon.dir',
    password: newPassword,
  });
  assert.equal(goodLogin.status, 201);
});

test('Password reset requests: unmatched login manual bind, rejection, staff reset auto-resolve, and legacy outbox backfill', async () => {
  const sanRes = await ctx.admin.call('/superadmin/sanatoriums', 'POST', { name: 'Chortoq Tog‘lari' });
  assert.equal(sanRes.status, 201);
  const dirRes = await ctx.admin.call('/superadmin/director-assignments', 'POST', {
    sanatorium_id: sanRes.body.id,
    name: 'Sardor Direktor',
    login: 'sardor.dir',
    phone: '+998905556677',
    temporary_password: testPassword,
  });
  assert.equal(dirRes.status, 201);
  const sardorUserId = dirRes.body.membership.userId;

  const anon = new Client(ctx.base);

  // 1. Unmatched login (typo)
  const typoReq = await anon.call('/auth/partner-forgot-password', 'POST', {
    login: 'sardor.typo',
    phone: '+998905556677',
    note: 'Loginimni ham aniq eslolmayapman',
  });
  assert.equal(typoReq.status, 201);

  const listPending = await ctx.admin.call('/superadmin/password-resets?status=PENDING&q=sardor.typo');
  assert.equal(listPending.status, 200);
  assert.equal(listPending.body.data.length, 1);
  const reqRow = listPending.body.data[0];
  assert.equal(reqRow.userFound, false);
  assert.equal(reqRow.userId, null);

  // Trying to resolve without user_id returns 422 TARGET_USER_REQUIRED
  const missingUser = await ctx.admin.call(`/superadmin/password-resets/${reqRow.id}/resolve`, 'POST', {
    new_password: 'Manual-Bind-2026!',
    confirm_password: 'Manual-Bind-2026!',
  });
  assert.equal(missingUser.status, 422);
  assert.equal(missingUser.body.code, 'TARGET_USER_REQUIRED');

  // Resolving WITH manual user_id succeeds
  const manualResolve = await ctx.admin.call(`/superadmin/password-resets/${reqRow.id}/resolve`, 'POST', {
    user_id: sardorUserId,
    new_password: 'Manual-Bind-2026!',
    confirm_password: 'Manual-Bind-2026!',
    reason: 'Telefon raqami bo‘yicha Sardor hisobi topildi',
  });
  assert.equal(manualResolve.status, 201, JSON.stringify(manualResolve.body));
  assert.equal(manualResolve.body.request.status, 'RESOLVED');
  assert.equal(manualResolve.body.request.userId, sardorUserId);

  // 2. Rejecting a bogus request requires valid reason
  const bogus = await anon.call('/auth/partner-forgot-password', 'POST', {
    login: 'unknown.spam',
    note: 'tasodifiy',
  });
  assert.equal(bogus.status, 201);
  const bogusRow = (await ctx.admin.call('/superadmin/password-resets?status=PENDING&q=unknown.spam')).body.data[0];

  const badReject = await ctx.admin.call(`/superadmin/password-resets/${bogusRow.id}/reject`, 'POST', {
    reason: 'ok',
  });
  assert.equal(badReject.status, 422);

  const rejectRes = await ctx.admin.call(`/superadmin/password-resets/${bogusRow.id}/reject`, 'POST', {
    version: bogusRow.version,
    reason: 'Bunday hamkor hisobi bazada mavjud emas',
  });
  assert.equal(rejectRes.status, 201);
  assert.equal(rejectRes.body.request.status, 'REJECTED');
  assert.equal(rejectRes.body.request.decisionReason, 'Bunday hamkor hisobi bazada mavjud emas');

  // 3. Resetting password from Staff section auto-resolves open PasswordResetRequest
  const openForSardor = await anon.call('/auth/partner-forgot-password', 'POST', {
    login: 'sardor.dir',
    note: 'Yana unutdim',
  });
  assert.equal(openForSardor.status, 201);
  const beforeStaffReset = await ctx.admin.call('/superadmin/password-resets?status=PENDING&q=sardor.dir');
  assert.equal(beforeStaffReset.body.data.length, 1);

  const staffResetRes = await ctx.admin.call(`/superadmin/staff/${sardorUserId}/reset-password`, 'POST', {
    new_password: 'Staff-Reset-2026!',
    confirm_password: 'Staff-Reset-2026!',
  });
  assert.equal(staffResetRes.status, 201);

  const afterStaffReset = await ctx.admin.call('/superadmin/password-resets?status=PENDING&q=sardor.dir');
  assert.equal(afterStaffReset.body.data.length, 0);

  // 4. Legacy OutboxEvent backfill imports events emitted without request_id (and is idempotent)
  const legacyEventId = randomUUID();
  await ctx.db.outboxEvent.create({
    data: {
      id: legacyEventId,
      topic: 'partner.password_reset_requested',
      payload: {
        attempted_login: 'legacy.partner',
        user_found: false,
        contact_phone: '+998901002030',
        note: 'Eski tizimdan qolgan ariza',
        ip: '203.0.113.10',
      },
    },
  });
  const resetSvc = ctx.app.get(PasswordResetService);
  const imported1 = await resetSvc.backfillFromOutbox(50);
  assert.equal(imported1, 1);
  const imported2 = await resetSvc.backfillFromOutbox(50);
  assert.equal(imported2, 0, 'Backfill must be idempotent');

  const legacyRow = await ctx.admin.call(`/superadmin/password-resets/${legacyEventId}`);
  assert.equal(legacyRow.status, 200);
  assert.equal(legacyRow.body.attemptedLogin, 'legacy.partner');
  assert.equal(legacyRow.body.status, 'PENDING');
});
