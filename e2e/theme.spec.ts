import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { image, upload } from "./helpers";

const html = "html";

test("follows the system theme and remembers a choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./");
  await expect(page.locator(html)).toHaveAttribute("data-theme", "dark");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator(html)).toHaveAttribute("data-theme", "light");

  await page.getByTitle("Dark theme").click();
  await expect(page.locator(html)).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator(html)).toHaveAttribute("data-theme", "dark");

  await page.getByTitle("System theme").click();
  await expect(page.locator(html)).toHaveAttribute("data-theme", "light");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`passes the accessibility scan in the ${colorScheme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("./");
    const scan = async () =>
      (await new AxeBuilder({ page }).analyze()).violations;
    // Dark pages stay hidden for a moment while the app starts
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Retried, because a scan made during a fade-in reports low contrast
    await expect.poll(scan).toEqual([]);

    await upload(page, await image(page, "one.png"));
    await upload(page, await image(page, "two.png"));
    await expect(
      page.getByRole("button", { name: /Download all images/ }),
    ).toBeEnabled();
    // Retried, because a scan made during a fade-in reports low contrast
    await expect.poll(scan).toEqual([]);
  });
}
