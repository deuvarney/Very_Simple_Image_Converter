import { readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { contents, image, inspect, upload } from "./helpers";

const controlled = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller !== null);

const heic = "e2e/fixtures/blue.heic";

const dotDownloads = (page: Page) =>
  page.getByRole("button", { name: /^Download dot as/ });

test("starts and converts offline without the large codecs", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await controlled(page);
  const file = await image(page, "dot.png");

  await context.setOffline(true);
  await page.reload();
  await upload(page, file);
  await expect(dotDownloads(page)).toHaveCount(3);
});

test("asks to reconnect for a codec it lacks, then finishes", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await controlled(page);
  const file = await image(page, "dot.png");

  await context.setOffline(true);
  await page.getByRole("checkbox", { name: "AVIF" }).check();
  await upload(page, file);
  await page.locator("input[type=file]").setInputFiles(heic);

  // The formats that need nothing extra are still produced
  await expect(dotDownloads(page)).toHaveCount(3);
  await expect(page.getByText(/download what AVIF needs/)).toBeVisible();
  await expect(page.getByText(/download what HEIC needs/)).toBeVisible();

  await context.setOffline(false);
  for (const name of ["dot", "blue"]) {
    await expect(
      page.getByRole("button", { name: `Download ${name} as AVIF` }),
    ).toBeVisible();
  }
});

test("keeps a used codec for offline use", async ({ page, context }) => {
  await page.goto("./");
  await controlled(page);
  await page.getByRole("checkbox", { name: "AVIF" }).check();
  await page.locator("input[type=file]").setInputFiles(heic);
  await expect(
    page.getByRole("button", { name: "Download blue as AVIF" }),
  ).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  // The choice is remembered, and restored once the app has started
  await expect(page.getByRole("checkbox", { name: "AVIF" })).toBeChecked();
  await page.locator("input[type=file]").setInputFiles(heic);
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download blue as AVIF" }).click();
  const bytes = await contents(await downloading);
  expect((await inspect(page, bytes)).width).toBe(64);
});

test("can be installed", async ({ page, request }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifestURL = new URL(href!, page.url());
  const manifest = await (await request.get(manifestURL.href)).json();

  expect(new URL(manifest.start_url, manifestURL).href).toBe(page.url());
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, manifestURL).href);
    expect(response.ok()).toBe(true);
  }
  // The tab icons, without which browsers ask for /favicon.ico and get a 404
  const icons = await page
    .locator('link[rel="icon"]')
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLLinkElement).href),
    );
  expect(icons.some((href) => href.endsWith("/favicon.ico"))).toBe(true);
  for (const href of icons) {
    expect((await request.get(href)).ok()).toBe(true);
  }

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
  await expect(
    page.getByText("Unsupported file type: notes.txt"),
  ).toBeVisible();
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

test("opens a language page offline", async ({ page, context }) => {
  await page.goto("./");
  await controlled(page);
  await context.setOffline(true);
  await page.goto("./ja/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await upload(page, await image(page, "dot.png"));
  await expect(page.getByRole("heading", { name: "dot" })).toBeVisible();
});

test("can switch to a language not used before, while offline", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await controlled(page);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByTitle("Français").click();
  await expect(
    page.getByRole("button", { name: /Choisir/ }).first(),
  ).toBeVisible();
});
