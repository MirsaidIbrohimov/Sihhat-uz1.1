import assert from "node:assert/strict";
import test from "node:test";
import { AuthController } from "../src/auth/auth.controller";
import { PaymentController } from "../src/payments/payment.controller";

test("PaymentController.quickCheckout rejects unauthenticated requests with 401 and accepts authenticated CUSTOMER Bearer token", async () => {
  let calledActorId: string | undefined;
  const mockTez: any = {
    quickCheckout: async (_body: unknown, actorId?: string) => {
      calledActorId = actorId;
      return {
        order_id: "order-1",
        booking_id: "booking-1",
        reference: "BR-49281",
        amount: "45000000",
        checkout_url: "https://tezcheck.uz/pay/test-token",
      };
    },
  };
  const mockAuth: any = {
    authenticate: async (token: string, channel: string) => {
      if (token === "valid-customer-token" && channel === "MOBILE") {
        return { id: "cust-uuid-1", kind: "CUSTOMER" };
      }
      throw new Error("invalid");
    },
  };

  const controller = new PaymentController({ config: { PAYMENT_MODE: "tezcheck" } } as any, mockTez, mockAuth);

  // 1. Without Authorization header -> throws 401 UNAUTHENTICATED
  await assert.rejects(
    () => controller.quickCheckout({ sanatorium_id: "s-1" }, undefined),
    (err: any) => err?.status === 401 || /avval email orqali/i.test(String(err?.message || err)),
  );

  // 2. With forged token -> throws 401
  await assert.rejects(
    () => controller.quickCheckout({ sanatorium_id: "s-1" }, "Bearer forged-token"),
    (err: any) => err?.status === 401 || /avval email orqali/i.test(String(err?.message || err)),
  );

  // 3. With valid CUSTOMER Bearer token -> succeeds and binds actorId
  const ok = await controller.quickCheckout(
    { sanatorium_id: "s-1" },
    "Bearer valid-customer-token",
  );
  assert.equal(ok.reference, "BR-49281");
  assert.equal(calledActorId, "cust-uuid-1");
});

test("AuthController.refresh and logout isolate Bearer customer sessions from staff cookies", async () => {
  const refreshCalls: Array<{ token: string; channel: string }> = [];
  const clearedCookies: string[] = [];

  const mockAuthService: any = {
    config: { NODE_ENV: "development", PUBLIC_DEMO_ENABLED: false },
    refresh: async (token: string, channel: string) => {
      refreshCalls.push({ token, channel });
      return {
        access_token: "new_access_" + channel,
        refresh_token: "new_refresh_" + channel,
        csrf_token: "new_csrf",
        expires_at: new Date(Date.now() + 60_000).toISOString(),
        refresh_expires_at: new Date(Date.now() + 86400_000).toISOString(),
        user: { id: "u-1", kind: channel === "MOBILE" ? "CUSTOMER" : "SUPERADMIN" },
      };
    },
    logout: async () => ({ success: true }),
  };

  const controller = new AuthController(mockAuthService);
  const resMock: any = {
    cookie: () => {},
    clearCookie: (name: string) => clearedCookies.push(name),
  };

  // Explicit refresh_token in body uses MOBILE channel even when sihhat_refresh cookie exists
  const explicit = await controller.refresh(
    { refresh_token: "customer_refresh_token_12345678901234567890" },
    {
      cookies: { sihhat_refresh: "admin_cookie_refresh_token" },
      header: () => undefined,
      ip: "127.0.0.1",
    } as any,
    resMock,
  );
  assert.equal(refreshCalls.at(-1)?.channel, "MOBILE");
  assert.equal((explicit as any).access_token, "new_access_MOBILE");

  // Bearer logout does NOT clear staff/admin web cookies
  await controller.logout(
    { id: "u-1", kind: "CUSTOMER", memberships: [] } as any,
    {},
    {
      headers: { authorization: "Bearer customer_access_token" },
      header: () => undefined,
      ip: "127.0.0.1",
    } as any,
    resMock,
  );
  assert.deepEqual(clearedCookies, []);

  // Cookie-based web logout DOES clear web cookies
  await controller.logout(
    { id: "admin-1", kind: "SUPERADMIN", memberships: [] } as any,
    {},
    {
      headers: {},
      header: () => undefined,
      ip: "127.0.0.1",
    } as any,
    resMock,
  );
  assert.deepEqual(clearedCookies, ["sihhat_access", "sihhat_refresh", "sihhat_csrf"]);
});
