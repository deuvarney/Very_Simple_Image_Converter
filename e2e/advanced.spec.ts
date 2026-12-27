import { expect, test } from "@playwright/test";
import { contents, image, inspect, upload } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.getByText("Advanced").click();
});

const save = async (page: import("@playwright/test").Page, name: RegExp) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name }).click(),
  ]);
  return {
    file: download.suggestedFilename(),
    bytes: await contents(download),
  };
};

test("rotates, fills the JPEG background and names the file", async ({
  page,
}) => {
  await page.getByLabel("Rotate").click();
  await page.getByTitle("90°").click();
  const color = page.getByLabel("JPEG background colour");
  await color.fill("#0000ff");
  await color.blur();
  const pattern = page.getByLabel("File name");
  await pattern.fill("{name}-{width}x{height}");
  await pattern.blur();

  await upload(page, await image(page, "dot.png", 80, 60));
  const { file, bytes } = await save(page, /^Download dot as JPEG/);
  expect(file).toBe("dot-60x80.jpg");
  const result = await inspect(page, bytes);
  expect([result.width, result.height]).toEqual([60, 80]);
  const [red, green, blue] = result.pixel;
  expect(blue).toBeGreaterThan(200);
  expect(red + green).toBeLessThan(60);
});

test("writes lossless WebP", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Lossless WebP" }).check();
  await upload(page, await image(page, "dot.png"));
  const { bytes } = await save(page, /^Download dot as WEBP/);
  // Lossless WebP holds a "VP8L" chunk
  expect(bytes.toString("latin1")).toContain("VP8L");
});

test("says when a target size cannot be met", async ({ page }) => {
  const target = page.getByLabel("Target file size");
  await target.fill("1");
  await target.blur();
  await upload(page, await image(page, "big.png", 1000, 800));
  await expect(page.getByText(/under the target size/)).toBeVisible();
});
