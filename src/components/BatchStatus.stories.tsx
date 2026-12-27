import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";
import type { Conversion } from "@/lib/conversionStore";
import { DEFAULT_SETTINGS } from "@/lib/formats";
import BatchStatus from "./BatchStatus";

const batch = (["done", "converting", "queued"] as const).map(
  (status, index): Conversion => ({
    id: String(index),
    name: `image ${index + 1}`,
    file: new File([], "image.png"),
    status,
    inBatch: true,
  }),
);

const meta = {
  title: "Batch/BatchStatus",
  component: BatchStatus,
  args: {
    conversions: batch,
    deferred: null,
    proposed: null,
    onCancel: fn(),
    onResolve: fn(),
    onDropDeferred: fn(),
  },
} satisfies Meta<typeof BatchStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InProgress: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Cancel/ }));
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

export const ChangesDeferred: Story = {
  args: { deferred: DEFAULT_SETTINGS },
};

export const AskingWhatToDo: Story = {
  args: { proposed: DEFAULT_SETTINGS },
  // A dialog cannot sit inside the documentation page
  tags: ["!autodocs"],
  play: async ({ args, userEvent }) => {
    const dialog = await screen.findByRole("dialog");
    // It fades in
    await waitFor(() => expect(dialog).toBeVisible());
    await userEvent.click(screen.getByRole("button", { name: /Keep/ }));
    await expect(args.onResolve).toHaveBeenCalledWith("keep");
  },
};
