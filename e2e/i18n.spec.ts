import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGUAGE_CODES, LANGUAGES } from "../src/lib/languages";
import { image, upload } from "./helpers";

const messages = (code: string) =>
  JSON.parse(readFileSync(`src/messages/${code}.json`, "utf8")) as Record<
    string,
    Record<string, string>
  >;

/** "group.name" → the {placeholders} it uses. */
const shape = (code: string) =>
  Object.fromEntries(
    Object.entries(messages(code)).flatMap(([group, entries]) =>
      Object.entries(entries).map(([name, text]) => [
        `${group}.${name}`,
        [
          ...new Set([...text.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1])),
        ].sort(),
      ]),
    ),
  );

test("every language has the same messages and placeholders", () => {
  expect(readdirSync("src/messages").sort()).toEqual(
    LANGUAGE_CODES.map((code) => `${code}.json`).sort(),
  );
  for (const code of LANGUAGE_CODES) {
    expect(shape(code), code).toEqual(shape("en"));
  }
});

for (const code of LANGUAGE_CODES) {
  test(`fits a phone screen and labels buttons properly in ${code}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`./?lang=${code}`);
    const { header, card } = messages(code);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      header.title,
    );
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      LANGUAGES[code].dir,
    );
    await upload(page, await image(page, "a.png"), await image(page, "b.png"));
    await expect(
      page.getByRole("button", {
        name: card.removeName.replace("{name}", "b"),
      }),
    ).toBeVisible();
    await expect(page.locator(".ant-spin")).toHaveCount(0);

    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width).toBeLessThanOrEqual(360);
    // Retried, because a scan made during a fade-in reports low contrast
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
      .toEqual([]);
  });
}

test("switches language without losing images, and remembers it", async ({
  page,
}) => {
  await page.goto("./");
  await upload(page, await image(page, "dot.png"));

  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByTitle("العربية").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page).toHaveTitle(messages("ar").header.title);
  await expect(page.getByRole("heading", { name: "dot" })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

test.describe("with a French browser", () => {
  test.use({ locale: "fr-CA" });

  test("starts in French", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      messages("fr").header.title,
    );
  });
});

test("has a pre-rendered page for each language", async ({ request }) => {
  for (const code of LANGUAGE_CODES) {
    const path = code === "en" ? "./" : `./${code}/`;
    const html = await (await request.get(path)).text();
    const { header } = messages(code);
    expect(html).toContain(`<html lang="${LANGUAGES[code].locale}"`);
    expect(html).toContain(`<title>${header.title}</title>`);
    expect(html).toContain('hrefLang="x-default"');
    expect(html).toContain("og.png");
  }
});

test("moves to the language's address without losing images", async ({
  page,
}) => {
  await page.goto("./fr/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    messages("fr").header.title,
  );
  await upload(page, await image(page, "dot.png"));

  await page.getByRole("combobox", { name: "Langue" }).click();
  await page.getByTitle("Deutsch").click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.getByRole("heading", { name: "dot" })).toBeVisible();

  await page.getByRole("combobox", { name: "Sprache" }).click();
  await page.getByTitle("English").click();
  await expect(page).not.toHaveURL(/\/de\/$/);
  await expect(page.getByRole("heading", { name: "dot" })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("downloads only the language being shown", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", async (response) => {
    if (response.url().endsWith(".js")) scripts.push(await response.text());
  });
  // Block the service worker, which saves every language for offline use
  await page.route("**/sw.js", (route) => route.abort());
  await page.goto("./", { waitUntil: "networkidle" });
  const japanese = "画像を選択";
  expect(scripts.join()).not.toContain(japanese);

  await page.goto("./ja/", { waitUntil: "networkidle" });
  await expect(page.getByText(japanese)).toBeVisible();
});
