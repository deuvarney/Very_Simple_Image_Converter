import { expect, test } from "@playwright/test";
import { gif } from "../src/lib/gifFixture";
import { contents, upload } from "./helpers";

const moving = {
  name: "blink.gif",
  mimeType: "image/gif",
  buffer: Buffer.from(
    gif([
      [255, 0, 0],
      [0, 0, 255],
    ]),
  ),
};

test("keeps animation, or says that this browser cannot", async ({ page }) => {
  await page.goto("./");
  await upload(page, moving);
  const button = page.getByRole("button", { name: /^Download blink as WEBP/ });
  await expect(button).toBeVisible();

  const readsFrames = await page.evaluate(() => "ImageDecoder" in window);
  if (!readsFrames) {
    await expect(page.getByText(/only convert the first frame/)).toBeVisible();
    return;
  }
  await expect(page.getByText(/Only WEBP keeps the animation/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button.click(),
  ]);
  const frames = await page.evaluate(
    async (base64) => {
      const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const decoder = new ImageDecoder({ data, type: "image/webp" });
      await decoder.tracks.ready;
      await decoder.completed;
      const colors = [];
      const count = decoder.tracks.selectedTrack!.frameCount;
      for (let frameIndex = 0; frameIndex < count; frameIndex++) {
        const { image } = await decoder.decode({ frameIndex });
        const canvas = new OffscreenCanvas(8, 8);
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const [red, , blue] = context.getImageData(4, 4, 1, 1).data;
        colors.push(red > blue ? "red" : "blue");
      }
      return colors;
    },
    (await contents(download)).toString("base64"),
  );
  expect(frames).toEqual(["red", "blue"]);
});
