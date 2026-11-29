import { test, expect } from "@playwright/test";

test("sihhat.uz: Kirish -> Foydalanuvchi -> Email OTP -> 5 bo‘limli shaxsiy kabinet va bron qilish", async ({
  page,
}) => {
  let otpRequestedEmail = "";
  let bookingCreated = false;

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (path === "/api/catalog/sanatoriums" && method === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
              name: "Zomin Sog‘lomlik Maskani",
              region: "Jizzax viloyati, Zomin tumani",
              address: "Duoba qishlog‘i",
              meals: "3 mahal parhez ovqat",
              description: "Tog‘ havosi va zamonaviy fizioterapiya.",
              directions: "Nafas yo‘llari va asab tizimi.",
              services: ["Fizioterapiya", "Massaj", "Tuzli g‘or"],
              amenities: ["Wi-Fi", "Basseyn"],
              from_amount: "45000000",
              rating: { average: 4.9, count: 18 },
            },
          ],
          total: 1,
          page: 1,
          pages: 1,
          limit: 20,
        },
      });
      return;
    }

    if (path.startsWith("/api/catalog/sanatoriums/") && method === "GET") {
      await route.fulfill({
        json: {
          id: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
          name: "Zomin Sog‘lomlik Maskani",
          region: "Jizzax viloyati, Zomin tumani",
          meals: "3 mahal parhez ovqat",
          description: "Tog‘ havosi va zamonaviy fizioterapiya.",
          directions: "Nafas yo‘llari va asab tizimi.",
          services: ["Fizioterapiya", "Massaj"],
          amenities: ["Wi-Fi", "Basseyn"],
          room_types: [
            { id: "e8a1562b-87b2-4d2a-89aa-56a8f1022222", name: "Standart xona", maxGuests: 2 },
          ],
          rate_plans: [
            {
              id: "c5123d44-98e1-4567-bf12-aa2222222222",
              roomTypeId: "e8a1562b-87b2-4d2a-89aa-56a8f1022222",
              name: "Standart to‘liq davolash",
              baseAmount: "45000000",
              mode: "ROOM",
              policy: { id: "aaaa1111-2222-4333-8444-555555555555", name: "24 soat oldin bepul bekor qilish" },
            },
          ],
        },
      });
      return;
    }

    if (path === "/api/catalog/ads" && method === "GET") {
      await route.fulfill({ json: [] });
      return;
    }

    if (path === "/api/catalog/home" && method === "GET") {
      await route.fulfill({ json: { featured: [], articles: [] } });
      return;
    }

    if (path === "/api/auth/customer/otp/request" && method === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      otpRequestedEmail = body.email;
      await route.fulfill({
        status: 201,
        json: {
          challenge_id: "11111111-2222-4333-8444-555555555555",
          expires_at: new Date(Date.now() + 120_000).toISOString(),
          resend_after: 60,
        },
      });
      return;
    }

    if (path === "/api/auth/customer/otp/verify" && method === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      if (body.code !== "654321") {
        await route.fulfill({
          status: 401,
          json: { code: "OTP_INVALID", message: "Kod xato" },
        });
        return;
      }
      await route.fulfill({
        status: 201,
        json: {
          access_token: "test_customer_access_token_1234567890",
          refresh_token: "test_customer_refresh_token_12345678901234567890",
          csrf_token: "test_csrf",
          expires_at: new Date(Date.now() + 1800_000).toISOString(),
          refresh_expires_at: new Date(Date.now() + 86400_000 * 30).toISOString(),
          session_id: "99999999-2222-4333-8444-555555555555",
          user: {
            id: "77777777-2222-4333-8444-555555555555",
            publicId: 548291,
            kind: "CUSTOMER",
            name: "Azizbek Karimov",
            email: otpRequestedEmail || "azizbek@mail.uz",
            login: otpRequestedEmail || "azizbek@mail.uz",
            phone: "+998901234567",
            avatarUrl: null,
            must_change_password: false,
          },
        },
      });
      return;
    }

    if (path === "/api/auth/me" && method === "GET") {
      await route.fulfill({
        json: {
          id: "77777777-2222-4333-8444-555555555555",
          publicId: 548291,
          kind: "CUSTOMER",
          name: "Azizbek Karimov",
          email: otpRequestedEmail || "azizbek@mail.uz",
          login: otpRequestedEmail || "azizbek@mail.uz",
          phone: "+998901234567",
          avatarUrl: null,
        },
      });
      return;
    }

    if (path === "/api/customer/favorites" && method === "GET") {
      await route.fulfill({ json: [] });
      return;
    }

    if (path === "/api/notifications" && method === "GET") {
      await route.fulfill({ json: [] });
      return;
    }

    if (path === "/api/customer/quotes" && method === "POST") {
      await route.fulfill({
        status: 201,
        json: {
          id: "22222222-3333-4444-8555-666666666666",
          amount: "135000000",
          data: {
            nights: 3,
            policies: [
              { id: "aaaa1111-2222-4333-8444-555555555555", name: "24 soat oldin bepul bekor qilish" },
            ],
            items: [{ adults: 1, children_ages: [], amount: "135000000" }],
            total_amount: "135000000",
          },
        },
      });
      return;
    }

    if (path === "/api/customer/bookings/hold" && method === "POST") {
      bookingCreated = true;
      await route.fulfill({
        status: 201,
        json: {
          id: "33333333-4444-4555-8666-777777777777",
          reference: "BR-58291",
          sanatoriumId: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
          sanatorium_name: "Zomin Sog‘lomlik Maskani",
          status: "CONFIRMED",
          amount: "135000000",
          checkIn: "2026-12-05",
          checkOut: "2026-12-08",
          guest: { name: "Azizbek Karimov", phone: "+998901234567" },
          items: [{ adults: 1, childrenAges: [], amount: "135000000" }],
        },
      });
      return;
    }

    if (path.startsWith("/api/customer/bookings") && method === "GET") {
      if (path.endsWith("/33333333-4444-4555-8666-777777777777")) {
        await route.fulfill({
          json: {
            id: "33333333-4444-4555-8666-777777777777",
            reference: "BR-58291",
            sanatoriumId: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
            sanatorium_name: "Zomin Sog‘lomlik Maskani",
            status: "CONFIRMED",
            amount: "135000000",
            checkIn: "2026-12-05",
            checkOut: "2026-12-08",
            guest: { name: "Azizbek Karimov", phone: "+998901234567" },
            items: [{ adults: 1, childrenAges: [], amount: "135000000" }],
          },
        });
        return;
      }
      await route.fulfill({
        json: {
          data: bookingCreated
            ? [
                {
                  id: "33333333-4444-4555-8666-777777777777",
                  reference: "BR-58291",
                  sanatoriumId: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
                  sanatorium_name: "Zomin Sog‘lomlik Maskani",
                  status: "CONFIRMED",
                  amount: "135000000",
                  checkIn: "2026-12-05",
                  checkOut: "2026-12-08",
                },
              ]
            : [],
          total: bookingCreated ? 1 : 0,
          page: 1,
          pages: 1,
          limit: 30,
        },
      });
      return;
    }

    if (path === "/api/ai/messages" && method === "POST") {
      await route.fulfill({
        json: {
          message: "Zomin Sog‘lomlik Maskani tog‘ havosi bilan nafas yo‘llariga juda foydali.",
          cards: [
            {
              id: "4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3",
              name: "Zomin Sog‘lomlik Maskani",
              region: "Jizzax viloyati, Zomin tumani",
            },
          ],
          faq: [],
        },
      });
      return;
    }

    if (path === "/api/auth/logout" && method === "POST") {
      await route.fulfill({ json: { success: true } });
      return;
    }

    await route.fulfill({ json: { ok: true } });
  });

  // 1. Open sihhat.uz -> unauthenticated public site is displayed
  await page.goto("http://localhost:3000/");
  await expect(page.getByRole("heading", { name: /Sog‘lom hayot sari/i })).toBeVisible();

  // 2. Trying to book before logging in opens the Email OTP login prompt
  await page.getByRole("button", { name: /Batafsil/i }).first().click();
  await page.getByRole("button", { name: /^Bron qilish/i }).first().click();
  await expect(page.getByRole("heading", { name: "Foydalanuvchi kirishi" })).toBeVisible();
  await page.getByRole("button", { name: "Yopish" }).click();

  // 3. Top "Kirish" -> "Foydalanuvchi" -> Email -> 6-digit OTP -> Account opens
  await page.getByRole("button", { name: "Kirish" }).first().click();
  const userOption = page.getByRole("button", { name: /Foydalanuvchi/i });
  await expect(userOption).toBeVisible();
  await userOption.click();

  await page.getByLabel(/Elektron pochta/i).fill("azizbek@mail.uz");
  await page.getByRole("button", { name: /Tasdiqlash kodini yuborish/i }).click();

  await expect(page.getByText("azizbek@mail.uz")).toBeVisible();
  expect(otpRequestedEmail).toBe("azizbek@mail.uz");
  await page.getByLabel(/6 xonali kodni kiriting/i).fill("654321");

  // 4. All 5 mobile-web sections appear!
  const nav = page.getByRole("navigation", { name: "Asosiy bo‘limlar" });
  await expect(nav.getByRole("button", { name: "Bosh sahifa" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Sanatoriyalar" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Bronlar" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "AI chat" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Profil" })).toBeVisible();

  // 5. Book a sanatorium from Sanatoriyalar tab -> lands on Bronlar with QR voucher
  await nav.getByRole("button", { name: "Sanatoriyalar" }).click();
  await page.getByRole("button", { name: "Bron qilish", exact: true }).first().click();
  await page.getByRole("button", { name: /Bron yaratish va to‘lovga o‘tish/i }).click();

  await expect(page.getByText("BR-58291").first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Elektron bron QR-kodi" })).toBeVisible();

  // 6. Check AI chat & Profil (and verify mobile 5-tab bottom navigation at 390x844) -> Logout returns to public landing page
  await nav.getByRole("button", { name: "AI chat" }).click();
  await expect(page.getByRole("heading", { name: "Sihhat AI Maslahatchi" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileDock = page.getByRole("navigation", { name: "Mobil bo‘limlar navigatsiyasi" });
  await expect(mobileDock.getByRole("button", { name: "Bosh sahifa" })).toBeVisible();
  await expect(mobileDock.getByRole("button", { name: "Sanatoriyalar" })).toBeVisible();
  await expect(mobileDock.getByRole("button", { name: "Bronlar" })).toBeVisible();
  await expect(mobileDock.getByRole("button", { name: "AI chat" })).toBeVisible();
  await expect(mobileDock.getByRole("button", { name: "Profil" })).toBeVisible();

  await mobileDock.getByRole("button", { name: "Profil" }).click();
  await expect(page.getByText("ID: #548291")).toBeVisible();
  await page.getByRole("button", { name: /Hisobdan chiqish/i }).click();

  await expect(page.getByRole("heading", { name: /Sog‘lom hayot sari/i })).toBeVisible();
});
