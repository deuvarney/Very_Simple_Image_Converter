import { expect, test, type Page } from "@playwright/test";
import JSZip from "jszip";
import { contents, image, inspect, upload } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

async function save(page: Page, buttonName: string) {
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  return downloading;
}

const cards = (page: Page) =>
  page.getByRole("list", { name: "Converted images" }).getByRole("listitem");

test("downloads a single format under the original name", async ({ page }) => {
  await upload(page, await image(page, "photo.2026.final.png"));

  for (const [label, extension] of [
    ["WEBP", "webp"],
    ["PNG", "png"],
    ["JPEG", "jpg"],
  ]) {
    const download = await save(
      page,
      `Download photo.2026.final as ${label}`,
    );
    expect(download.suggestedFilename()).toBe(`photo.2026.final.${extension}`);
    const result = await inspect(page, await contents(download));
    expect([result.width, result.height]).toEqual([80, 60]);
  }
});

test("zips every format and fills transparency with white in JPEG", async ({
  page,
}) => {
  await upload(page, await image(page, "dot.png"));
  const download = await save(page, "Download all formats of dot");
  const zip = await JSZip.loadAsync(await contents(download));
  expect(Object.keys(zip.files).sort()).toEqual([
    "dot.jpg",
    "dot.png",
    "dot.webp",
  ]);

  const jpeg = await zip.file("dot.jpg")!.async("nodebuffer");
  const png = await zip.file("dot.png")!.async("nodebuffer");
  expect((await inspect(page, jpeg)).pixel).toEqual([255, 255, 255, 255]);
  expect((await inspect(page, png)).pixel[3]).toBe(0);
});

test("keeps files with the same name separate", async ({ page }) => {
  await upload(page, await image(page, "same.png"));
  await upload(page, await image(page, "same.jpg"));
  await expect(cards(page)).toHaveCount(2);

  await page.getByRole("button", { name: "Remove same", exact: true }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("same (2)");
});

test("rejects unsupported and unreadable files", async ({ page }) => {
  await upload(page, {
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByText("Unsupported file type")).toBeVisible();

  await upload(page, {
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("not really a png"),
  });
  await expect(page.getByText("Could not convert broken.png")).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
});

test("can be used with a keyboard on a phone-sized screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await upload(page, await image(page, "a-rather-long-file-name-for-a-phone.png"));
  const remove = page.getByRole("button", { name: /^Remove/ });
  await expect(remove).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);

  await remove.press("Enter");
  await expect(cards(page)).toHaveCount(0);
});
