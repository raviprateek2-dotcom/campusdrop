import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results", "screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe("CampusDrop E2E & Visual Audit", () => {
  test("verifies /api/health and 401/403 RBAC enforcement", async ({ request }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const hJson = await health.json();
    expect(hJson.status).toBe("ok");

    // 401 unauthenticated admin takedown
    const unauth = await request.post("/api/admin/takedown", {
      data: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "TAKEDOWN", reason: "E2E test" },
    });
    expect(unauth.status()).toBe(401);

    // Sign in as student -> 403 on admin takedown
    await request.post("/api/auth/login", { data: { role: "STUDENT" } });
    const forbidden = await request.post("/api/admin/takedown", {
      data: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "TAKEDOWN", reason: "E2E test" },
    });
    expect(forbidden.status()).toBe(403);
  });

  test("renders all core routes cleanly at 1440x900 (Light & Dark) and 375x812 (Mobile + Reduced Motion)", async ({
    page,
  }) => {
    const routes = [
      { path: "/", name: "home" },
      { path: "/colleges", name: "colleges" },
      { path: "/colleges/uwa-perth", name: "college-uwa" },
      { path: "/gallery", name: "gallery" },
      { path: "/customize", name: "customize" },
      { path: "/cart", name: "cart" },
      { path: "/drop/iitb-powai-420-hoodie", name: "drop" },
      { path: "/orders/ord_demo_101/track", name: "track" },
      { path: "/admin", name: "admin" },
      { path: "/portal/vendor", name: "vendor" },
    ];

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Desktop 1440x900 Light
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const r of routes) {
      await page.goto(r.path, { waitUntil: "networkidle" });
      await expect(page.locator("body")).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `desktop-light-${r.name}.png`) });
    }
    expect(pageErrors).toEqual([]);

    // Desktop 1440x900 Dark on Home & Cart
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByLabel("Toggle color theme").click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-dark-home.png") });
    await page.goto("/cart", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-dark-cart.png") });

    // Mobile 375x812 with reduced motion
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 375, height: 812 });
    for (const r of [routes[0], routes[2], routes[4], routes[6]]) {
      await page.goto(r.path, { waitUntil: "networkidle" });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `mobile-375-${r.name}.png`) });
    }
  });

  test("end-to-end bulk cart CSV import and checkout flow", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/cart", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Import Matrix Lines/i }).click();
    await expect(page.getByText(/IIT Bombay • HOODIE/i)).toBeVisible();
    await page.getByRole("button", { name: /Lock Price & Place Split Order/i }).click();
    await page.waitForURL(/\/orders\/ord_.*\/track/);
    await expect(page.getByText(/Start-to-Campus-Delivery Tracker/i)).toBeVisible();
  });
});
