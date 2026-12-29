import { test, expect, type Page } from "@playwright/test";

async function assertAllVisibleImagesHealthy(page: Page) {
  const results = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    return imgs
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
      })
      .map((img) => {
        const rect = img.getBoundingClientRect();
        const naturalRatio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 0;
        const renderedRatio = rect.height > 0 ? rect.width / rect.height : 0;
        const ratioDelta = naturalRatio > 0 ? Math.abs(naturalRatio - renderedRatio) / naturalRatio : 1;
        return {
          src: img.getAttribute("src") ?? "",
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          ratioDelta,
        };
      });
  });

  for (const r of results) {
    expect(r.complete, `Image not complete: ${r.src}`).toBe(true);
    expect(r.naturalWidth, `Image broken (naturalWidth=0): ${r.src}`).toBeGreaterThan(0);
    expect(r.ratioDelta, `Image aspect ratio distorted (${r.ratioDelta}): ${r.src}`).toBeLessThan(0.25);
  }
}

test.describe("v8 Per-College Media, Image Integrity & Full Click Journey Audit", () => {
  test("verifies unique college & gallery images and zero broken/distorted imgs across all routes in Light/Dark & 375px", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const badResponses: string[] = [];

    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("/api/orders/") && !res.url().includes("/api/vendor/") && !res.url().includes("/api/admin/")) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Check /colleges uniqueness
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/colleges", { waitUntil: "networkidle" });
    await assertAllVisibleImagesHealthy(page);

    const collegeImgSrcs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? ""),
    );
    expect(collegeImgSrcs.length).toBeGreaterThanOrEqual(10);
    expect(new Set(collegeImgSrcs).size).toBe(collegeImgSrcs.length);

    // Check /gallery uniqueness
    await page.goto("/gallery", { waitUntil: "networkidle" });
    await assertAllVisibleImagesHealthy(page);
    const gallerySrcs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? ""),
    );
    expect(gallerySrcs.length).toBeGreaterThanOrEqual(6);
    expect(new Set(gallerySrcs).size).toBe(gallerySrcs.length);

    // Check all key routes in Light 1440x900
    const routes = [
      "/",
      "/colleges/iim-kozhikode",
      "/colleges/uwa",
      "/customize",
      "/cart",
      "/drop/e2e-sandbox-drop",
      "/admin",
      "/portal/vendor",
    ];
    for (const r of routes) {
      await page.goto(r, { waitUntil: "networkidle" });
      await assertAllVisibleImagesHealthy(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `Desktop overflow on ${r}`).toBe(false);
    }

    // Toggle Dark Mode & check 375x812 mobile
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByLabel("Toggle color theme").click();
    await page.setViewportSize({ width: 375, height: 812 });
    for (const r of ["/", "/colleges/uwa", "/gallery", "/customize", "/cart"]) {
      await page.goto(r, { waitUntil: "networkidle" });
      await assertAllVisibleImagesHealthy(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `Mobile 375px overflow on ${r}`).toBe(false);
    }

    expect(badResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("executes full interactive click journey: Gallery Steal This Fit -> Customize -> Cart -> Checkout -> Track", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Start at /gallery, filter & click Steal This Fit -> lands on /customize with preloaded params
    await page.goto("/gallery", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /Clone into Customizer/i }).first().click();
    await page.waitForURL(/\/customize\?clone=/);
    await expect(page.getByText(/Campus Merch Customizer/i)).toBeVisible();

    // 2. Click Emotion Preset & Add to Bulk Cart
    await page.getByRole("button", { name: "Convocation Gold" }).click();
    await page.getByRole("button", { name: /Add to Bulk Cart/i }).click();
    await expect(page.getByText(/Open Full Bulk Cart & Checkout/i)).toBeVisible();

    // 3. Navigate to /cart, checkout -> lands on /orders/[id]/track
    await page.getByRole("link", { name: /Open Full Bulk Cart & Checkout/i }).click();
    await page.waitForURL(/\/cart/);
    await page.getByRole("button", { name: /Lock Price & Place Split Order/i }).click();
    await page.waitForURL(/\/orders\/ord_.*\/track/);
    await expect(page.getByText(/Start-to-Campus-Delivery Tracker/i)).toBeVisible();
  });
});
