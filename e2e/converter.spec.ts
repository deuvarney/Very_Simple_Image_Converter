import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { contents, image, inspect, upload } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("downloads a single format under the original name", async ({ page }) => {
  await upload(page, await image(page, "photo.2026.final.png"));
  const buttons = page.getByRole("button", { name: /Click to Download/ });

  for (const [index, extension] of ["webp", "png", "jpg"].entries()) {
    const downloading = page.waitForEvent("download");
    await buttons.nth(index).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(`photo.2026.final.${extension}`);
    const result = await inspect(page, await contents(download));
    expect([result.width, result.height]).toEqual([80, 60]);
  }
});

test("zips every format and fills transparency with white in JPEG", async ({
  page,
}) => {
  await upload(page, await image(page, "dot.png"));
  const downloading = page.waitForEvent("download");
  await page.getByText("Download All Images").click();
  const zip = await JSZip.loadAsync(await contents(await downloading));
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
  const rows = page.locator(".ant-table-tbody tr.ant-table-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText("same (2)");

  await page.getByText("Delete", { exact: true }).first().click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("same (2)");
});

test("rejects unsupported files", async ({ page }) => {
  await upload(page, {
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByText(/You can only upload/)).toBeVisible();
});
