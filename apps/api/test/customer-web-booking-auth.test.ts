import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { setup, Client } from "./helpers";
import { sanatorium } from "./fixtures";

let ctx: Awaited<ReturnType<typeof setup>>;

before(async () => {
  ctx = await setup();
});

after(async () => {
  await ctx?.app.close();
});

test("Web customer Email OTP login, session isolation from staff cookies, and authenticated booking gate", async () => {
  const place = await sanatorium(ctx.admin);
  const anon = new Client(ctx.base);

  // 1. Unauthenticated booking / quick-checkout is strictly rejected with 401
  const unauthQuick = await anon.call("/payments/quick-checkout", "POST", {
    sanatorium_id: place.id,
    rate_plan_id: place.rate.id,
    guest_name: "Anonim Mehmon",
    guest_phone: "+998901112233",
    nights: 2,
  });
  assert.equal(unauthQuick.status, 401);
  assert.equal(unauthQuick.body.code, "UNAUTHENTICATED");

  const unauthHold = await anon.call("/customer/bookings/hold", "POST", {});
  assert.equal(unauthHold.status, 401);

  // 2. Customer requests Email OTP on sihhat.uz and verifies 6-digit code -> account created
  const email = `web.foydalanuvchi.${Date.now()}@example.com`;
  const webHeaders = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36",
    "X-Device-Label": "Chrome · Windows (sihhat.uz)",
  };
  const otpReq = await anon.call(
    "/auth/customer/otp/request",
    "POST",
    { email },
    webHeaders,
  );
  assert.equal(otpReq.status, 201);
  const sentCode = ctx.auth.email.sent.get(otpReq.body.challenge_id);
  assert.ok(sentCode && /^\d{6}$/.test(sentCode));

  const otpVerify = await anon.call(
    "/auth/customer/otp/verify",
    "POST",
    { challenge_id: otpReq.body.challenge_id, code: sentCode },
    webHeaders,
  );
  assert.equal(otpVerify.status, 201);
  assert.equal(otpVerify.body.user.kind, "CUSTOMER");
  assert.equal(otpVerify.body.user.email, email);
  assert.ok(typeof otpVerify.body.user.publicId === "number");

  const webCustomer = new Client(ctx.base);
  webCustomer.token = otpVerify.body.access_token;

  // 3. Refreshing customer's Bearer session with explicit refresh_token works even if browser sends cookies
  const adminCookieHeader = Array.from(ctx.admin.cookies.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  const refreshed = await anon.call(
    "/auth/refresh",
    "POST",
    { refresh_token: otpVerify.body.refresh_token },
    { ...webHeaders, Cookie: adminCookieHeader },
  );
  assert.equal(refreshed.status, 201);
  assert.equal(refreshed.body.user.kind, "CUSTOMER");
  assert.ok(refreshed.body.access_token);
  webCustomer.token = refreshed.body.access_token;

  // Admin cookie session remains completely intact
  const adminMe = await ctx.admin.call("/auth/me");
  assert.equal(adminMe.status, 200);
  assert.equal(adminMe.body.kind, "SUPERADMIN");

  // 4. Logged-in web customer creates a real quote, holds booking (BR-XXXXX), confirms payment, and views bookings
  const checkIn = new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10);
  const checkOut = new Date(Date.now() + 8 * 86400_000).toISOString().slice(0, 10);
  const qRes = await webCustomer.call("/customer/quotes", "POST", {
    sanatorium_id: place.id,
    check_in: checkIn,
    check_out: checkOut,
    items: [
      {
        room_type_id: place.type.id,
        rate_plan_id: place.rate.id,
        adults: 1,
        children_ages: [],
      },
    ],
  });
  assert.equal(qRes.status, 201);

  const holdRes = await webCustomer.call(
    "/customer/bookings/hold",
    "POST",
    {
      quote_id: qRes.body.id,
      accepted_policy_versions: qRes.body.data.policies.map((p: any) => p.id),
      guest: { name: "Veb Mijoz", phone: "+998903334455" },
    },
    { "Idempotency-Key": `hold-${Date.now()}` },
  );
  assert.equal(holdRes.status, 201);
  assert.match(holdRes.body.reference, /^BR-\d{5}$/);

  const checkoutRes = await webCustomer.call(
    `/customer/bookings/${holdRes.body.id}/checkout`,
    "POST",
    {},
    { "Idempotency-Key": `co-${Date.now()}` },
  );
  assert.equal(checkoutRes.status, 201);

  const confirmRes = await webCustomer.call(
    `/payments/${checkoutRes.body.order_id}/local-confirm`,
    "POST",
    {},
    { "Idempotency-Key": `lc-${Date.now()}` },
  );
  assert.equal(confirmRes.status, 201);

  const myBookings = await webCustomer.call("/customer/bookings");
  assert.equal(myBookings.status, 200);
  assert.equal(myBookings.body.total, 1);
  assert.equal(myBookings.body.data[0].status, "CONFIRMED");
  assert.equal(myBookings.body.data[0].reference, holdRes.body.reference);

  // 5. Customer logs out via Bearer token without clearing admin cookies
  const logoutRes = await webCustomer.call(
    "/auth/logout",
    "POST",
    {},
    { ...webHeaders, Cookie: adminCookieHeader },
  );
  assert.equal(logoutRes.status, 201);
  assert.equal(logoutRes.headers.get("set-cookie"), null);
  assert.equal((await webCustomer.call("/auth/me")).status, 401);
  assert.equal((await ctx.admin.call("/auth/me")).status, 200);
});
