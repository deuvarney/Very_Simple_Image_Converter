import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  test: {
    // The logic that unit tests own; the browser code is covered by e2e/
    coverage: {
      include: [
        "src/lib/{animation,conversionStore,converter,formats,languages,limits,names,settings,sizes,target}.ts",
      ],
      thresholds: { statements: 80, branches: 70, functions: 80, lines: 80 },
    },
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
