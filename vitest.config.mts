import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias: { "@": path("./src") } },
        // Browser tests of the whole app live in e2e/ and run with Playwright
        test: { name: "unit", include: ["src/**/*.test.ts"] },
      },
      {
        // Every story is rendered, scanned for accessibility and played
        plugins: [storybookTest({ configDir: path("./.storybook") })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
