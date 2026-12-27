import { expect, test } from "@playwright/test";

// The published copy sits in a sub-folder, where a wrong path breaks assets
// that the story tests, run from the root, would still find
test("the published Storybook loads everything it asks for", async ({
  page,
}) => {
  const failed: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(response.url());
  });

  await page.goto("./storybook/iframe.html?id=page-sections--header");
  const logo = page.locator("#storybook-root img");
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  await page.goto("./storybook/");
  await expect(
    page.frameLocator("#storybook-preview-iframe").locator("body"),
  ).toBeVisible();
  await expect(page.locator("#storybook-explorer-tree")).toContainText(
    "ResultCard",
  );
  expect(failed).toEqual([]);
});

test("is linked from the footer, without leaving the converter", async ({
  page,
}) => {
  await page.goto("./");
  const [storybook] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "Component library" }).click(),
  ]);
  await expect(storybook).toHaveURL(/\/storybook\//);
  await expect(storybook.locator("#storybook-explorer-tree")).toContainText(
    "ResultCard",
  );
});
