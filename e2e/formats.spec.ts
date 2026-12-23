import { expect, test, type Page } from "@playwright/test";
import { contents, image, inspect, upload } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

async function save(page: Page, name: string) {
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name }).click();
  return contents(await downloading);
}

/** A 2×2, 24-bit, solid red bitmap. */
function bmp() {
  const data = Buffer.alloc(70);
  data.write("BM");
  data.writeUInt32LE(70, 2);
  data.writeUInt32LE(54, 10);
  data.writeUInt32LE(40, 14);
  data.writeInt32LE(2, 18);
  data.writeInt32LE(2, 22);
  data.writeUInt16LE(1, 26);
  data.writeUInt16LE(24, 28);
  // Pixels are blue, green, red; rows are padded to four bytes
  for (const offset of [54, 57, 62, 65]) data[offset + 2] = 255;
  return data;
}

test("reads GIF and BMP", async ({ page }) => {
  // The smallest GIF: one transparent pixel
  const gif = Buffer.from(
    "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    "base64",
  );
  await upload(
    page,
    { name: "dot.gif", mimeType: "image/gif", buffer: gif },
    { name: "red.bmp", mimeType: "image/bmp", buffer: bmp() },
  );
  const dot = await inspect(page, await save(page, "Download dot as PNG"));
  expect([dot.width, dot.height]).toEqual([1, 1]);
  const red = await inspect(page, await save(page, "Download red as PNG"));
  expect(red.pixel).toEqual([255, 0, 0, 255]);
});

test("draws SVG at its own size, or at the chosen one", async ({ page }) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20">
    <rect width="40" height="20" fill="#00f"/></svg>`;
  await upload(page, {
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(svg),
  });
  const small = await inspect(page, await save(page, "Download logo as PNG"));
  expect([small.width, small.height]).toEqual([40, 20]);

  await page.getByRole("combobox", { name: "Longest side" }).click();
  await page.getByTitle("640 px").click();
  await expect(page.getByText("640 × 320")).toBeVisible();
});

test("writes an ICO with the standard favicon sizes", async ({ page }) => {
  await page.getByRole("checkbox", { name: "ICO" }).check();
  await upload(page, await image(page, "icon.png", 300, 200));
  const ico = await save(page, "Download icon as ICO");

  expect([ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([1, 4]);
  const entries = [0, 1, 2, 3].map((index) => 6 + 16 * index);
  expect(entries.map((at) => ico[at] || 256)).toEqual([16, 32, 48, 256]);

  for (const at of entries) {
    const start = ico.readUInt32LE(at + 12);
    const png = ico.subarray(start, start + ico.readUInt32LE(at + 8));
    const size = ico[at] || 256;
    expect(await inspect(page, png)).toMatchObject({
      width: size,
      height: size,
    });
  }
});
