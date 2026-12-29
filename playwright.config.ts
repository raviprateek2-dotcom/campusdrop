import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run start",
    url: "http://127.0.0.1:3000/api/health",
    reuseExistingServer: true,
    timeout: 60_000,
    env: {
      SESSION_SECRET: "campusdrop_e2e_session_secret_32chars_verified",
      CSRF_SECRET: "campusdrop_e2e_csrf_secret_32chars_verified",
      SIGNED_URL_SECRET: "campusdrop_e2e_signed_url_secret_32chars",
    },
  },
});
