import { test, expect } from "@playwright/test";
import {
  NOTIFICATION_RULE_CATALOG,
  NOTIFICATION_RULE_CATEGORIES,
} from "../../apps/api/src/outbox/notification-rules.catalog";

function buildRulesState(overrides: Map<string, Record<string, any>>) {
  let enabledCount = 0;
  let customizedCount = 0;
  const channelStats = {
    in_app: { enabled: 0, supported: 0 },
    push: { enabled: 0, supported: 0 },
    telegram: { enabled: 0, supported: 0 },
    email: { enabled: 0, supported: 0 },
  };

  const rules = NOTIFICATION_RULE_CATALOG.map((def) => {
    const ov = overrides.get(def.topic);
    const enabled = ov?.enabled ?? true;
    const inAppEnabled = def.supportedChannels.inApp ? (ov?.in_app_enabled ?? true) : false;
    const pushEnabled = def.supportedChannels.push ? (ov?.push_enabled ?? true) : false;
    const telegramEnabled = def.supportedChannels.telegram ? (ov?.telegram_enabled ?? true) : false;
    const emailEnabled = def.supportedChannels.email ? (ov?.email_enabled ?? true) : false;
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
      updated_at: ov ? new Date().toISOString() : null,
      updated_by: ov ? "admin-uuid-1" : null,
      updated_by_name: ov ? "Bosh Superadmin" : null,
    };
  });

  const categories = NOTIFICATION_RULE_CATEGORIES.map((cat) => {
    const items = rules.filter((r) => r.category === cat.id);
    return {
      ...cat,
      total: items.length,
      enabled_count: items.filter((r) => r.enabled).length,
      disabled_count: items.filter((r) => !r.enabled).length,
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
    note: "Tizimga kirish va xavfsizlik tasdiqlash OTP kodlari (Email/SMS) doimo faol qoladi.",
  };
}

test("Superadmin Xabarlar nazorati: yoqish/o‘chirish, kanal nazorati, bo‘lim bo‘yicha boshqaruv, qidiruv va standartga qaytarish", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  const overrides = new Map<string, Record<string, any>>();

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (path === "/api/auth/me") {
      await route.fulfill({
        json: {
          id: "admin-uuid-1",
          publicId: 100001,
          kind: "SUPERADMIN",
          name: "Bosh Superadmin",
          email: "superadmin@sihhat.uz",
          login: "superadmin",
          sessionId: "sess-1",
          mustChangePassword: false,
          memberships: [],
          csrf_token: "csrf-test",
        },
      });
      return;
    }

    if (path === "/api/superadmin/sanatoriums") {
      await route.fulfill({ json: { data: [], total: 0, page: 1, limit: 20, pages: 1 } });
      return;
    }

    if (path === "/api/superadmin/partner-registrations") {
      await route.fulfill({ json: { data: [], total: 0, page: 1, limit: 20, pages: 1 } });
      return;
    }

    if (path === "/api/superadmin/notification-rules" && method === "GET") {
      await route.fulfill({ json: buildRulesState(overrides) });
      return;
    }

    if (path === "/api/superadmin/notification-rules" && method === "PATCH") {
      const body = JSON.parse(req.postData() || "{}");
      const prev = overrides.get(body.topic) ?? {};
      overrides.set(body.topic, { ...prev, ...body });
      await route.fulfill({ json: buildRulesState(overrides) });
      return;
    }

    if (path === "/api/superadmin/notification-rules/bulk" && method === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      for (const def of NOTIFICATION_RULE_CATALOG) {
        if (body.category && def.category !== body.category) continue;
        const prev = overrides.get(def.topic) ?? {};
        overrides.set(def.topic, { ...prev, enabled: body.enabled });
      }
      await route.fulfill({ status: 201, json: buildRulesState(overrides) });
      return;
    }

    if (path === "/api/superadmin/notification-rules/reset" && method === "POST") {
      overrides.clear();
      await route.fulfill({ status: 201, json: buildRulesState(overrides) });
      return;
    }

    if (path === "/api/notifications") {
      await route.fulfill({ json: [] });
      return;
    }

    await route.fulfill({ json: {} });
  });

  await page.goto("http://localhost:3000/superadmin/notification-rules");

  // 1. Page heading, sidebar item, and KPI cards load cleanly
  await expect(page.getByRole("heading", { name: "Xabarlar nazorati", level: 1 })).toBeVisible();
  await expect(page.locator(".nr-rule-row")).toHaveCount(NOTIFICATION_RULE_CATALOG.length);

  // 2. Toggle master switch OFF for auth.bruteforce_alert
  const bruteRow = page.locator('[data-topic="auth.bruteforce_alert"]');
  const bruteSwitch = bruteRow.getByRole("switch");
  await expect(bruteSwitch).toHaveAttribute("aria-checked", "true");
  await bruteSwitch.click();
  await expect(bruteSwitch).toHaveAttribute("aria-checked", "false");
  await expect(bruteRow).toContainText("O‘chirilgan");

  // 3. Re-enable auth.bruteforce_alert and disable only Email channel
  await bruteSwitch.click();
  await expect(bruteSwitch).toHaveAttribute("aria-checked", "true");
  const emailChip = bruteRow.getByRole("button", { name: /Email/i });
  await expect(emailChip).toHaveAttribute("aria-pressed", "true");
  await emailChip.click();
  await expect(emailChip).toHaveAttribute("aria-pressed", "false");

  // 4. Bulk disable bookings category
  const bookingsSection = page.locator('section[aria-label="Bronlar va mehmonlar"]');
  await bookingsSection.getByRole("button", { name: "Barchasini o‘chirish" }).click();
  await expect(bookingsSection).toContainText("0 / 6 faol");

  // 5. Filter by "O‘chirilgan" shows the 6 disabled booking rules
  await page.getByRole("button", { name: /O‘chirilgan \(6\)/ }).click();
  await expect(page.locator(".nr-rule-row")).toHaveCount(6);

  // 6. Search filters precisely
  await page.getByLabel("Xabar holatlarini qidirish").fill("Check-in");
  await expect(page.locator(".nr-rule-row")).toHaveCount(1);
  await expect(page.locator('[data-topic="booking.checked_in"]')).toBeVisible();
  await page.getByLabel("Xabar holatlarini qidirish").fill("");
  await page.getByRole("button", { name: "Barchasi", exact: true }).first().click();

  // 7. Reset back to default enabled state via confirmation banner
  await page.getByRole("button", { name: "Standart holatga qaytarish" }).click();
  await page.getByRole("button", { name: "Ha, barchasini yoqish" }).click();
  await expect(bookingsSection).toContainText("6 / 6 faol");
  await expect(emailChip).toHaveAttribute("aria-pressed", "true");

  // 8. Mobile 390px viewport layout renders cleanly with 0 page errors
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "Xabarlar nazorati", level: 1 })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("Hamkor panelida Xabarlar nazorati bo‘limi ko‘rinmaydi va to‘g‘ridan-to‘g‘ri kirish cheklanadi", async ({
  page,
}) => {
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/auth/me") {
      await route.fulfill({
        json: {
          id: "partner-uuid-1",
          publicId: 200001,
          kind: "STAFF",
          name: "Sanatoriya Direktori",
          login: "director",
          sessionId: "sess-2",
          mustChangePassword: false,
          memberships: [
            {
              id: "mem-1",
              sanatoriumId: "san-1",
              role: "DIRECTOR",
              status: "ACTIVE",
              permissions: ["bookings.read", "reports.operational.read", "messages.send"],
              version: 1,
            },
          ],
          csrf_token: "csrf-partner",
        },
      });
      return;
    }
    if (url.pathname === "/api/partner/sanatoriums") {
      await route.fulfill({
        json: { data: [{ id: "san-1", name: "Chortoq Sanatoriyasi" }], total: 1, page: 1, limit: 20, pages: 1 },
      });
      return;
    }
    await route.fulfill({ json: {} });
  });

  await page.goto("http://localhost:3001/hamkorlar/notification-rules");
  await expect(page.getByText("Bu sahifaga kirish uchun ruxsat yo‘q")).toBeVisible();
  await expect(page.getByRole("button", { name: "Xabarlar nazorati" })).toHaveCount(0);
});
