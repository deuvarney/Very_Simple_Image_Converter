import { expect, test } from "@playwright/test";
import { image, upload } from "./helpers";

test("cannot send data to another site", async ({ page }) => {
  let reached = false;
  await page.route("https://example.com/**", (route) => {
    reached = true;
    return route.fulfill({ body: "ok" });
  });
  await page.goto("./");
  const sent = await page.evaluate(() =>
    fetch("https://example.com/", { method: "POST", body: "data" }).then(
      () => true,
      () => false,
    ),
  );
  expect(sent).toBe(false);
  expect(reached).toBe(false);
});

// A policy that is too strict breaks features without failing loudly
test("blocks nothing the app needs", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content.Security.Policy/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  for (const path of ["./", "./ar/"]) await page.goto(path);
  await page.goto("./");
  await page.getByRole("checkbox", { name: "AVIF" }).check();
  await page.getByRole("checkbox", { name: "ICO" }).check();
  await upload(page, await image(page, "a.png"));
  await expect(page.getByRole("status")).toHaveText(
    "1 image ready to download",
  );
  await page.getByRole("img", { name: "a", exact: true }).click();
  expect(violations).toEqual([]);
});
