import { expect, test } from "@playwright/test";
import { image, upload } from "./helpers";

// Also run against the live site after each deploy (see deploy.yml)
test("loads and converts an image", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("./");
  await upload(page, await image(page, "smoke.png"));
  await expect(page.getByRole("status")).toHaveText(
    "1 image ready to download",
  );
  expect(errors).toEqual([]);
});
