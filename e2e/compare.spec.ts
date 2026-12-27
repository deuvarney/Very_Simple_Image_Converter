import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { image, upload } from "./helpers";

test("compares the original with each result", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByText("Advanced").click();
  await page.getByLabel("Rotate").click();
  await page.getByTitle("90°").click();
  await upload(page, await image(page, "dot.png", 80, 60));
  await page.getByRole("button", { name: "Compare: dot" }).click();

  const dialog = page.getByRole("dialog", { name: "Before and after: dot" });
  // Turned like the result, so the two line up
  const original = dialog.locator("canvas");
  await expect(original).toHaveAttribute("width", "60");
  const drawn = () =>
    original.evaluate((canvas: HTMLCanvasElement) => {
      const context = canvas.getContext("2d")!;
      return context.getImageData(30, 40, 1, 1).data[3];
    });
  await expect.poll(drawn).toBe(255);

  const slider = dialog.getByRole("slider", { name: "Slide to compare" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue("51");

  await dialog.getByTitle("JPEG").click();
  await expect(dialog.getByRole("img", { name: "Converted" })).toBeVisible();

  await expect
    .poll(async () => {
      const scan = await new AxeBuilder({ page })
        .include(".ant-modal")
        .analyze();
      return scan.violations.map((violation) => violation.id);
    })
    .toEqual([]);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
