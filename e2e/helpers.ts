import { readFile } from "node:fs/promises";
import type { Download, Page } from "@playwright/test";

/** Draw a transparent image with a red dot and return it as an upload payload. */
export async function image(page: Page, name: string, width = 80, height = 60) {
  const base64 = await page.evaluate(
    ([width, height]) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#e33";
      context.beginPath();
      context.arc(width / 2, height / 2, height / 4, 0, Math.PI * 2);
      context.fill();
      return canvas.toDataURL("image/png").split(",")[1];
    },
    [width, height],
  );
  return { name, mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

export async function upload(
  page: Page,
  ...files: Awaited<ReturnType<typeof image>>[]
) {
  await page.locator("input[type=file]").first().setInputFiles(files);
}

export async function contents(download: Download) {
  return readFile(await download.path());
}

/** Decode an image in the browser and return its size and top-left pixel. */
export async function inspect(page: Page, bytes: Buffer) {
  return page.evaluate(async (base64) => {
    const data = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([data]));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    return {
      width: bitmap.width,
      height: bitmap.height,
      pixel: [...context.getImageData(0, 0, 1, 1).data],
    };
  }, bytes.toString("base64"));
}
