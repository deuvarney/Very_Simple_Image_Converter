import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Language } from "@/lib/languages";
import type { ThemePreference } from "@/lib/theme";
import LanguageSwitch from "./LanguageSwitch";
import ThemeSwitch from "./ThemeSwitch";

/** The two controls at the top of the page. */
function Switches({
  onTheme,
  onLanguage,
}: {
  onTheme: (value: ThemePreference) => void;
  onLanguage: (value: Language) => void;
}) {
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [language, setLanguage] = useState<Language>("en");

  return (
    <div style={{ display: "flex", gap: 8 }}>
      <LanguageSwitch
        value={language}
        onChange={(value) => {
          setLanguage(value);
          onLanguage(value);
        }}
      />
      <ThemeSwitch
        value={theme}
        onChange={(value) => {
          setTheme(value);
          onTheme(value);
        }}
      />
    </div>
  );
}

const meta = {
  title: "Page/Switches",
  component: Switches,
  args: { onTheme: fn(), onLanguage: fn() },
} satisfies Meta<typeof Switches>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Dark: Story = { globals: { theme: "dark" } };
