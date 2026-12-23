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
  test(`has readable contrast in the ${colorScheme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("./");
    const scan = () =>
      new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    expect((await scan()).violations).toEqual([]);

    await upload(page, await image(page, "one.png"));
    await upload(page, await image(page, "two.png"));
    await expect(
      page.getByRole("button", { name: /Download all images/ }),
    ).toBeEnabled();
    expect((await scan()).violations).toEqual([]);
  });
}
