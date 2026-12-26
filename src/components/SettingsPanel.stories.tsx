import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { DEFAULT_SETTINGS } from "@/lib/formats";
import SettingsPanel from "./SettingsPanel";

const meta = {
  title: "Settings/SettingsPanel",
  component: SettingsPanel,
  args: { settings: DEFAULT_SETTINGS, onChange: fn() },
  // Holds the chosen values, as the app does
  render: function Controlled(args) {
    const [settings, setSettings] = useState(args.settings);
    return (
      <SettingsPanel
        settings={settings}
        onChange={(changes) => {
          setSettings({ ...settings, ...changes });
          args.onChange(changes);
        }}
      />
    );
  },
} satisfies Meta<typeof SettingsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "AVIF" }));
    await expect(args.onChange).toHaveBeenCalledWith({
      formats: [...DEFAULT_SETTINGS.formats, "avif"],
    });
  },
};

export const LastFormatLocked: Story = {
  args: { settings: { ...DEFAULT_SETTINGS, formats: ["png"] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox", { name: "PNG" })).toBeDisabled();
  },
};

export const Dark: Story = { globals: { theme: "dark" } };
export const RightToLeft: Story = { globals: { language: "ar" } };
