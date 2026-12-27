import { defineConfig, devices } from "@playwright/test";

// Match the base path that GitHub Actions builds use (next.config.mjs)
const repo = process.env.GITHUB_ACTIONS
  ? process.env.GITHUB_REPOSITORY!.split("/")[1]
  : "";
// Set to test a deployed copy instead of ./out
const live = process.env.SITE_UNDER_TEST;
const baseURL = live ?? `http://127.0.0.1:4173${repo ? `/${repo}` : ""}/`;

// Tests run against the static export, so run `yarn build` first.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL },
  // WebKit stands in for Safari, which cannot encode WebP natively
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
      // Playwright cannot drive service workers reliably outside Chromium
      testIgnore: "**/pwa.spec.ts",
    },
  ],
  webServer: live
    ? undefined
    : {
        command: "node e2e/serve.mjs",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env.CI,
      },
});
