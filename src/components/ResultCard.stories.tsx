import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import type { Conversion } from "@/lib/conversionStore";
import { FORMATS, type Format } from "@/lib/formats";
import ResultCard from "./ResultCard";
import styles from "./converter.module.css";

const picture = URL.createObjectURL(
  new Blob(
    [
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240">' +
        '<rect width="320" height="240" fill="#4096ff"/>' +
        '<circle cx="90" cy="80" r="34" fill="#fff"/></svg>',
    ],
    { type: "image/svg+xml" },
  ),
);

const outputs = (...formats: Format[]) =>
  Object.fromEntries(
    formats.map((format, index) => [
      format,
      {
        url: picture,
        blob: new Blob([new Uint8Array((index + 1) * 40_000)], {
          type: FORMATS[format].mime,
        }),
      },
    ]),
  );

const image: Conversion = {
  id: "1",
  name: "holiday",
  file: new File([new Uint8Array(1_600_000)], "holiday.png"),
  status: "done",
  inBatch: false,
  width: 1600,
  height: 1200,
  outputs: outputs("webp", "png", "jpeg"),
};

const waiting: Partial<Conversion> = {
  width: undefined,
  height: undefined,
  outputs: undefined,
};

const meta = {
  title: "Results/ResultCard",
  component: ResultCard,
  args: { conversion: image, onRemove: fn(), onRetry: fn() },
  decorators: [
    (Story) => (
      <ul className={styles.results} style={{ maxWidth: 320 }}>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof ResultCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const state = (changes: Partial<Conversion>): Story => ({
  args: { conversion: { ...image, ...changes } },
});

export const Done: Story = {};
export const Queued = state({ ...waiting, status: "queued" });
export const Converting = state({ ...waiting, status: "converting" });
export const LongName = state({
  name: "a-very-long-file-name-from-a-camera-that-never-seems-to-end-2026",
});

export const Cancelled: Story = {
  ...state({ ...waiting, status: "cancelled" }),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Convert/ }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

export const Failed: Story = {
  ...state({ ...waiting, status: "failed" }),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Try again/ }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

/** The HEIC reader could not be downloaded, for example while offline. */
export const NeedsDownload = state({
  ...waiting,
  status: "failed",
  codec: "heic",
});

export const OneFormatMissing = state({
  outputs: outputs("png", "jpeg"),
  missing: ["webp"],
});

export const DarkArabic: Story = {
  ...state({ outputs: outputs("png"), missing: ["webp"] }),
  globals: { theme: "dark", language: "ar" },
};
