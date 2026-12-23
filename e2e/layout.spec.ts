import { expect, test, type Page } from "@playwright/test";

/** Where the main parts of the page sit. */
const positions = (page: Page) =>
  page.locator("main > *, [data-drop-area] p").evaluateAll((elements) =>
    elements.map((element) => {
      const { y, height } = element.getBoundingClientRect();
      return [Math.round(y), Math.round(height)];
    }),
  );

// Anything that differs here moves on screen when the scripts arrive
test("the exported page is already laid out like the app", async ({
  browser,
  baseURL,
}) => {
  const open = async (javaScriptEnabled: boolean) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled,
      viewport: { width: 412, height: 823 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    await page.goto("./", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    return page;
  };

  const exported = await positions(await open(false));
  const app = await open(true);
  await expect.poll(() => positions(app)).toEqual(exported);
});
