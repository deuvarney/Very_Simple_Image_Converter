import { readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { contents, image, inspect, upload } from "./helpers";

const controlled = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller !== null);

test("converts with no connection, including codecs not yet used", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await controlled(page);
  const file = await image(page, "dot.png");

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("checkbox", { name: "AVIF" }).check();
  await upload(page, file);
  await page
    .locator("input[type=file]")
    .setInputFiles("e2e/fixtures/blue.heic");

  for (const name of ["dot", "blue"]) {
    const downloading = page.waitForEvent("download");
    await page
      .getByRole("button", { name: `Download ${name} as AVIF` })
      .click();
    const bytes = await contents(await downloading);
    expect((await inspect(page, bytes)).width).toBeGreaterThan(0);
  }
});

test("can be installed", async ({ page, request }) => {
  await page.goto("./");
  const href = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  const manifestURL = new URL(href!, page.url());
  const manifest = await (await request.get(manifestURL.href)).json();

  expect(new URL(manifest.start_url, manifestURL).href).toBe(page.url());
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, manifestURL).href);
    expect(response.ok()).toBe(true);
  }
  // The tab icon, without which browsers ask for /favicon.ico and get a 404
  const icon = await page.locator('link[rel="icon"]').getAttribute("href");
  expect((await request.get(new URL(icon!, page.url()).href)).ok()).toBe(true);

  const session = await page.context().newCDPSession(page);
  const { errors } = await session.send("Page.getAppManifest");
  expect(errors).toEqual([]);
});

test("accepts files opened with the installed app", async ({ page }) => {
  await page.addInitScript(() => {
    const file = new File(["not a picture"], "notes.txt", {
      type: "text/plain",
    });
    // Chromium's own launchQueue is read-only, so redefine the property
    Object.defineProperty(window, "launchQueue", {
      value: {
        setConsumer: (
          consumer: Parameters<
            NonNullable<Window["launchQueue"]>["setConsumer"]
          >[0],
        ) =>
          setTimeout(() =>
            consumer({
              files: [{ getFile: async () => file } as FileSystemFileHandle],
            }),
          ),
      },
    });
  });
  await page.goto("./");
  await expect(page.getByText("Unsupported file type: notes.txt")).toBeVisible();
});

test("offers to reload when a new version is deployed", async ({ page }) => {
  await page.goto("./");
  await controlled(page);
  const original = await readFile("out/sw.js", "utf8");
  try {
    await writeFile("out/sw.js", `${original}\n// next version\n`);
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await expect(page.getByText("A new version is available")).toBeVisible();

    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Reload" }).click();
    await reloaded;
    await expect(page.getByText("A new version is available")).toHaveCount(0);
  } finally {
    await writeFile("out/sw.js", original);
  }
});
