import { expect, test, type Page } from "@playwright/test";
import { image, upload } from "./helpers";

declare global {
  interface Window {
    /** Let held conversions run, one at a time or all of them */
    release: (all?: boolean) => void;
  }
}

// Hold messages to the worker, so a batch stays "running" for as long as needed
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    const held: (() => void)[] = [];
    let holding = true;
    Worker.prototype.postMessage = function (...args: [unknown]) {
      if (holding) held.push(() => send.apply(this, args));
      else send.apply(this, args);
    };
    window.release = (all) => {
      if (all) holding = false;
      held.splice(0, all ? held.length : 1).forEach((run) => run());
    };
  });
  await page.goto("./");
});

async function startBatch(page: Page) {
  await upload(
    page,
    await image(page, "one.png"),
    await image(page, "two.png"),
    await image(page, "three.png"),
  );
  await expect(page.getByText("Converted 0 of 3")).toBeVisible();
}

const release = (page: Page, all = false) =>
  page.evaluate((all) => window.release(all), all);

const webpButtons = (page: Page) =>
  page.getByRole("button", { name: /^Download \w+ as WEBP/ });

async function turnOffWebp(page: Page, choice: string) {
  await page.getByRole("checkbox", { name: "WEBP" }).uncheck();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // A click made while the dialog is still animating in can be lost. Once one
  // lands the button goes, however long the dialog takes to close.
  await expect(async () => {
    if (await dialog.isVisible()) {
      await page.getByRole("button", { name: choice }).click({ timeout: 1000 });
    }
    await expect(dialog).toBeHidden({ timeout: 3000 });
  }).toPass();
}

test("shows progress and can cancel and resume", async ({ page }) => {
  await startBatch(page);
  await release(page);
  await expect(page.getByText("Converted 1 of 3")).toBeVisible();

  await page.getByRole("button", { name: "Cancel batch" }).click();
  await expect(page.getByText(/Converted \d of 3/)).toHaveCount(0);
  await expect(webpButtons(page)).toHaveCount(1);

  await release(page, true);
  await page.getByRole("button", { name: "Convert two" }).click();
  await expect(webpButtons(page)).toHaveCount(2);
});

test("finishes the batch before applying new settings", async ({ page }) => {
  await startBatch(page);
  await turnOffWebp(page, "After this batch, then redo all");
  await expect(page.getByText(/will apply when this batch/)).toBeVisible();

  // The running batch still uses the old settings
  await release(page);
  await expect(webpButtons(page)).toHaveCount(1);

  await release(page, true);
  await expect(page.getByRole("status")).toHaveText(
    "3 images ready to download",
  );
  await expect(webpButtons(page)).toHaveCount(0);
});

test("can apply new settings to waiting images only", async ({ page }) => {
  await startBatch(page);
  await turnOffWebp(page, "Only to images still waiting");
  await release(page, true);
  await expect(page.getByRole("status")).toHaveText(
    "3 images ready to download",
  );
  // Only the image already being converted kept WebP
  await expect(webpButtons(page)).toHaveCount(1);
});

test("can restart the batch with new settings", async ({ page }) => {
  await startBatch(page);
  await turnOffWebp(page, "Cancel the batch and restart now");
  await release(page, true);
  await expect(page.getByRole("status")).toHaveText(
    "3 images ready to download",
  );
  await expect(webpButtons(page)).toHaveCount(0);
});

test("changes nothing if the question is dismissed", async ({ page }) => {
  await startBatch(page);
  await page.getByRole("checkbox", { name: "WEBP" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("checkbox", { name: "WEBP" })).toBeChecked();
  await release(page, true);
  await expect(webpButtons(page)).toHaveCount(3);
});

test("clears all images and accepts pasted ones", async ({ page }) => {
  await release(page, true);
  await upload(
    page,
    await image(page, "one.png"),
    await image(page, "two.png"),
  );
  // Wait for the cards to stop changing size before clicking
  await expect(webpButtons(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Clear all" }).click();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(webpButtons(page)).toHaveCount(0);

  const { buffer } = await image(page, "pasted.png");
  await page.evaluate((base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const data = new DataTransfer();
    data.items.add(new File([bytes], "pasted.png", { type: "image/png" }));
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true }),
    );
  }, buffer.toString("base64"));
  await expect(webpButtons(page)).toHaveCount(1);
});
