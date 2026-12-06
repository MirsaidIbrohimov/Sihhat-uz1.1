import { test, expect } from "@playwright/test";

const origin = "http://localhost:3001";

test("partner login forgot-password flow submits request and superadmin PasswordResets section resolves & rejects requests", async ({
  page,
}) => {
  const requests = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      status: "PENDING",
      attemptedLogin: "zomin.direktor",
      contactPhone: "+998901234567",
      note: "Parolni unutib qo‘ydim, tezroq yordam bering",
      userFound: true,
      userId: "22222222-2222-4222-8222-222222222222",
      userPublicId: 482915,
      userName: "Olimjon Direktor",
      userLogin: "zomin.direktor",
      userEmail: "olimjon@zomin.uz",
      userPhone: "+998901234567",
      userRole: "DIRECTOR",
      sanatoriumId: "33333333-3333-4333-8333-333333333333",
      sanatoriumName: "Zomin Shifo",
      submittedIp: "198.51.100.42",
      submittedDevice: "Chrome · Windows",
      reviewedBy: null,
      reviewedAt: null,
      decisionReason: null,
      version: 1,
      createdAt: "2026-12-06T10:00:00.000Z",
      updatedAt: "2026-12-06T10:00:00.000Z",
      user: {
        id: "22222222-2222-4222-8222-222222222222",
        publicId: 482915,
        name: "Olimjon Direktor",
        login: "zomin.direktor",
        email: "olimjon@zomin.uz",
        phone: "+998901234567",
        status: "ACTIVE",
      },
      reviewer: null,
    },
    {
      id: "44444444-4444-4444-8444-444444444444",
      status: "PENDING",
      attemptedLogin: "noma.lum",
      contactPhone: "+998909998877",
      note: "Xato yozilgan login",
      userFound: false,
      userId: null,
      userPublicId: null,
      userName: null,
      userLogin: null,
      userEmail: null,
      userPhone: null,
      userRole: null,
      sanatoriumId: null,
      sanatoriumName: null,
      submittedIp: "203.0.113.5",
      submittedDevice: "Safari · iPhone (iOS)",
      reviewedBy: null,
      reviewedAt: null,
      decisionReason: null,
      version: 1,
      createdAt: "2026-12-06T11:00:00.000Z",
      updatedAt: "2026-12-06T11:00:00.000Z",
      user: null,
      reviewer: null,
    },
  ];

  let forgotPayload: any = null;
  let resolvePayload: any = null;
  let rejectPayload: any = null;
  let sessionMode: "NONE" | "SUPERADMIN" = "NONE";

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (path === "/api/auth/me" || path === "/api/auth/refresh") {
      if (sessionMode === "NONE") {
        await route.fulfill({ status: 401, json: { code: "UNAUTHORIZED", message: "Kirish kerak" } });
        return;
      }
      await route.fulfill({
        json: {
          id: "admin-1",
          publicId: 100001,
          kind: "SUPERADMIN",
          name: "Mirsaid Admin",
          login: "mirsaid",
          email: "admin@sihhat.uz",
          mustChangePassword: false,
          memberships: [],
        },
      });
      return;
    }

    if (path === "/api/auth/partner-forgot-password" && method === "POST") {
      forgotPayload = req.postDataJSON();
      await route.fulfill({
        status: 201,
        json: {
          success: true,
          message: "Parolni tiklash so‘rovi superadminga yuborildi.",
        },
      });
      return;
    }

    if (path === "/api/superadmin/password-resets" && method === "GET") {
      const status = url.searchParams.get("status");
      const filtered = status ? requests.filter((r) => r.status === status) : requests;
      await route.fulfill({
        json: {
          data: filtered,
          total: filtered.length,
          page: 1,
          limit: 15,
          pages: 1,
          pending_count: requests.filter((r) => r.status === "PENDING").length,
          resolved_count: requests.filter((r) => r.status === "RESOLVED").length,
          rejected_count: requests.filter((r) => r.status === "REJECTED").length,
        },
      });
      return;
    }

    if (path.endsWith("/resolve") && method === "POST") {
      resolvePayload = req.postDataJSON();
      const id = path.split("/")[4];
      const target = requests.find((r) => r.id === id);
      if (target) {
        target.status = "RESOLVED";
        target.decisionReason = resolvePayload.reason ?? null;
        target.reviewedAt = "2026-12-06T12:00:00.000Z";
        target.version += 1;
      }
      await route.fulfill({
        status: 201,
        json: {
          success: true,
          request: target,
          user: {
            id: target?.userId,
            name: target?.userName,
            login: target?.userLogin,
            email: target?.userEmail,
            phone: target?.userPhone,
          },
          email_status: "SENT",
        },
      });
      return;
    }

    if (path.endsWith("/reject") && method === "POST") {
      rejectPayload = req.postDataJSON();
      const id = path.split("/")[4];
      const target = requests.find((r) => r.id === id);
      if (target) {
        target.status = "REJECTED";
        target.decisionReason = rejectPayload.reason ?? null;
        target.reviewedAt = "2026-12-06T12:05:00.000Z";
        target.version += 1;
      }
      await route.fulfill({
        status: 201,
        json: {
          success: true,
          request: target,
        },
      });
      return;
    }

    if (path === "/api/superadmin/partner-registrations") {
      await route.fulfill({
        json: { data: [], total: 0, page: 1, pages: 1, limit: 1, pending_count: 0 },
      });
      return;
    }

    if (path === "/api/superadmin/sanatoriums") {
      await route.fulfill({
        json: {
          data: [{ id: "33333333-3333-4333-8333-333333333333", name: "Zomin Shifo" }],
          total: 1,
          page: 1,
          pages: 1,
          limit: 100,
        },
      });
      return;
    }

    if (path === "/api/superadmin/reports") {
      await route.fulfill({
        json: {
          sanatorium: null,
          generated_at: "2026-12-06T12:00:00.000Z",
          bookings: 0,
          booking_statuses: {},
          paid_bookings: [],
          room_nights: 0,
          guest_nights: 0,
          sellable_room_nights: 100,
          occupancy: 0,
          gmv: "0",
          refunds: "0",
          net_online_receipts: "0",
          verified_offline_receipts: "0",
          offline_cash_receipts: "0",
          offline_terminal_receipts: "0",
          unverified_offline_receipts: "0",
          paid_payouts: "0",
          sanatorium_payable: "0",
          refund_payable: "0",
          payout_in_transit: "0",
          receivable: "0",
          deferred_service_revenue: "0",
          platform_revenue: "0",
          currency: "UZS",
          minor_unit: "tiyin",
        },
      });
      return;
    }

    if (path === "/api/superadmin/ai/usage") {
      await route.fulfill({
        json: {
          requests: 0,
          input_tokens: 0,
          output_tokens: 0,
          unmetered_requests: 0,
          groups: [],
        },
      });
      return;
    }

    await route.fulfill({
      json: { data: [], total: 0, page: 1, pages: 1, limit: 20 },
    });
  });

  // 1. Partner login page: submit "Parolni unutdingizmi?"
  await page.goto(origin + "/hamkorlar");
  await page.getByRole("button", { name: "Parolni unutdingizmi?" }).click();
  await page.getByLabel(/Loginingiz yoki email/).fill("zomin.direktor");
  await page.getByLabel(/Bog‘lanish telefoni/).fill("+998901234567");
  await page.getByLabel(/Qo‘shimcha izoh/).fill("Parolni tiklab bering");
  await page.getByRole("button", { name: "Ariza yuborish" }).click();
  await expect(page.getByText(/Parolni tiklash arizangiz Superadminga yuborildi/)).toBeVisible();
  expect(forgotPayload?.login).toBe("zomin.direktor");

  // 2. Superadmin panel: navigate to "Parol tiklash arizalari"
  sessionMode = "SUPERADMIN";
  await page.goto(origin + "/superadmin");
  const navBtn = page.getByRole("button", { name: /Parol tiklash arizalari/ });
  await expect(navBtn).toBeVisible();
  await expect(navBtn.locator(".nav-count-badge")).toHaveText("2");
  await navBtn.click();

  await expect(page).toHaveURL(/\/superadmin\/password-resets$/);
  await expect(
    page.getByRole("heading", { name: "Parol tiklash arizalari", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("@zomin.direktor")).toBeVisible();
  await expect(page.getByText("@noma.lum")).toBeVisible();

  // 3. Open detail modal for first request and resolve using generated strong password
  const firstRow = page.locator("tr", { hasText: "@zomin.direktor" });
  await firstRow.getByRole("button", { name: "Batafsil" }).click();
  await expect(page.locator(".modal").getByText("198.51.100.42")).toBeVisible();
  await page.locator(".modal").getByRole("button", { name: "Parolni tiklash" }).click();
  await page.getByRole("button", { name: "Tasodifiy kuchli parol yaratish" }).click();
  await page.getByRole("button", { name: "Parolni tiklash va yopish" }).click();

  await expect(page.getByText("Olimjon Direktor uchun yangi parol o‘rnatildi")).toBeVisible();
  expect(resolvePayload?.new_password?.length).toBeGreaterThanOrEqual(8);
  await expect(navBtn.locator(".nav-count-badge")).toHaveText("1");

  // 4. Reject second (unmatched) request via row overflow menu
  const secondRow = page.locator("tr", { hasText: "@noma.lum" });
  await secondRow.getByRole("button", { name: /Boshqa amallar/ }).click();
  await page.getByRole("button", { name: "Rad etish" }).click();
  await page.getByLabel(/Rad etish sababi/).fill("Hisob bazada topilmadi");
  await page.locator(".modal").getByRole("button", { name: "Rad etish" }).click();

  await expect(page.getByText("Ushbu bo‘limda parol tiklash arizalari yo‘q")).toBeVisible();
  expect(rejectPayload?.reason).toBe("Hisob bazada topilmadi");
  await expect(navBtn.locator(".nav-count-badge")).toHaveCount(0);
});
