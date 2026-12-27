import { expect, test, type Page } from "@playwright/test";
import JSZip from "jszip";
import { contents, image, inspect, upload } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

async function save(page: Page, buttonName: string) {
  const downloading = page.waitForEvent("download");
  // Format buttons end with the file size, so match the start of the name
  await page.getByRole("button", { name: buttonName }).click();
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
    const download = await save(page, `Download photo.2026.final as ${label}`);
    expect(download.suggestedFilename()).toBe(`photo.2026.final.${extension}`);
    const result = await inspect(page, await contents(download));
    expect([result.width, result.height]).toEqual([80, 60]);
    if (label === "WEBP") {
      // Guards against a browser silently handing back a PNG
      const header = (await contents(download)).toString("latin1", 8, 12);
      expect(header).toBe("WEBP");
    }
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
  // Wait for the cards to stop changing size before clicking
  await expect(page.getByRole("status")).toHaveText(
    "2 images ready to download",
  );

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
  // It stays listed, with a reason and a way to retry or remove it
  await expect(cards(page)).toContainText("This image could not be converted.");
  await page.getByRole("button", { name: "Try again: broken" }).click();
  await expect(cards(page)).toContainText("This image could not be converted.");
  await page.getByRole("button", { name: "Remove broken" }).click();
  await expect(cards(page)).toHaveCount(0);
});

test("can be used with a keyboard on a phone-sized screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await upload(
    page,
    await image(page, "a-rather-long-file-name-for-a-phone.png"),
  );
  const remove = page.getByRole("button", { name: /^Remove/ });
  await expect(remove).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);

  await remove.press("Enter");
  await expect(cards(page)).toHaveCount(0);
});

test("applies format, size and quality settings", async ({ page }) => {
  await upload(page, await image(page, "wide.png", 2000, 1000));
  const webp = page.getByRole("button", { name: "Download wide as WEBP" });
  const jpeg = page.getByRole("button", { name: "Download wide as JPEG" });
  await expect(jpeg).toBeVisible();

  await page.getByRole("checkbox", { name: "WEBP" }).uncheck();
  await expect(jpeg).toBeVisible();
  await expect(webp).toHaveCount(0);

  await page.getByRole("combobox", { name: "Longest side" }).click();
  await page.getByTitle("640 px").click();
  await expect(cards(page)).toContainText("640 × 320");
  const resized = await save(page, "Download wide as JPEG");
  const before = await contents(resized);
  expect(await inspect(page, before)).toMatchObject({
    width: 640,
    height: 320,
  });

  await page.getByRole("slider").press("Home");
  await expect(page.getByText("Quality: 10")).toBeVisible();
  await expect
    .poll(async () => {
      const after = await save(page, "Download wide as JPEG");
      return (await contents(after)).length;
    })
    .toBeLessThan(before.length);
});

test("downloads every image in one ZIP", async ({ page }) => {
  await upload(
    page,
    await image(page, "one.png"),
    await image(page, "two.png"),
  );
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download all images/ }).click();
  const download = await downloading;
  const zip = await JSZip.loadAsync(await contents(download));
  expect(Object.keys(zip.files)).toHaveLength(6);
});

test("creates AVIF when asked", async ({ page }) => {
  await page.getByRole("checkbox", { name: "AVIF" }).check();
  await upload(page, await image(page, "dot.png"));
  const download = await save(page, "Download dot as AVIF");
  const bytes = await contents(download);
  expect(bytes.toString("latin1", 4, 12)).toBe("ftypavif");
  expect(await inspect(page, bytes)).toMatchObject({ width: 80, height: 60 });
});

test("reads HEIC photos", async ({ page }) => {
  await page
    .locator("input[type=file]")
    .setInputFiles("e2e/fixtures/blue.heic");
  const download = await save(page, "Download blue as PNG");
  const result = await inspect(page, await contents(download));
  expect([result.width, result.height]).toEqual([64, 48]);
  // HEIC is lossy, so allow for a little drift from the source colour
  const [red, green, blue] = result.pixel;
  expect(Math.abs(red - 0x20)).toBeLessThan(12);
  expect(Math.abs(green - 0x80)).toBeLessThan(12);
  expect(Math.abs(blue - 0xe0)).toBeLessThan(12);
});

test("keeps keyboard focus and announces progress", async ({ page }) => {
  await upload(
    page,
    await image(page, "one.png"),
    await image(page, "two.png"),
  );
  await expect(page.getByRole("status")).toHaveText(
    "2 images ready to download",
  );

  await page.getByRole("button", { name: "Remove one" }).press("Enter");
  await expect(page.getByRole("button", { name: "Remove two" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-drop-area] [role=button]")).toBeFocused();
});

test("styles the page before any script runs", async ({ request }) => {
  const html = await (await request.get("./")).text();
  expect(html).toMatch(/<style[^>]*>[\s\S]*\.ant-upload/);
});

test("keeps its own drop area styling over the library's", async ({ page }) => {
  const zone = page.locator("[data-drop-area] .ant-upload-drag");
  const inner = page.locator("[data-drop-area] .ant-upload-btn");
  await expect(zone).toHaveCSS("border-top-width", "2px");
  await expect(zone).toHaveCSS("border-top-left-radius", "16px");
  await expect(inner).toHaveCSS("padding-top", "40px");

  // Smaller once there are results
  await upload(page, await image(page, "dot.png"));
  await expect(inner).toHaveCSS("padding-top", "4px");
});

test("says how much smaller or larger each result is", async ({ page }) => {
  await page.goto("./");
  await upload(
    page,
    await image(page, "one.png", 400, 300),
    await image(page, "two.png", 400, 300),
  );
  await expect(
    page.getByRole("button", { name: /^Download one as WEBP .* smaller$/ }),
  ).toBeVisible();
  await expect(page.getByText(/All images, compared/)).toContainText(
    /WEBP \d+% smaller/,
  );
});

test("remembers settings between visits, and can reset them", async ({
  page,
}) => {
  await page.goto("./");
  const avif = page.getByRole("checkbox", { name: "AVIF" });
  const reset = page.getByRole("button", { name: "Reset settings" });
  await expect(reset).toBeDisabled();
  await avif.check();

  await page.reload();
  await expect(avif).toBeChecked();
  await reset.click();
  await expect(avif).not.toBeChecked();
});
