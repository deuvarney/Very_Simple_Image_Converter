import type { Decorator, Preview } from "@storybook/nextjs-vite";
import { Inter } from "next/font/google";
import { useEffect } from "react";
import Providers from "../src/components/Providers";
import { bundleFor } from "../src/i18n/all";
import { LANGUAGE_CODES, LANGUAGES, type Language } from "../src/lib/languages";
import "../src/app/globals.css";

const inter = Inter({ subsets: ["latin"] });

/** What the app sets on the real page: theme, language, direction and font. */
function Page({
  language,
  isDark,
  children,
}: {
  language: Language;
  isDark: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = isDark ? "dark" : "light";
    root.lang = LANGUAGES[language].locale;
    root.dir = LANGUAGES[language].dir;
    document.body.classList.add(inter.className);
  }, [language, isDark]);

  return (
    <Providers bundle={bundleFor(language)} isDark={isDark}>
      {children}
    </Providers>
  );
}

const withPage: Decorator = (Story, { globals }) => (
  <Page language={globals.language} isDark={globals.theme === "dark"}>
    <Story />
  </Page>
);

const preview: Preview = {
  decorators: [withPage],
  tags: ["autodocs"],
  initialGlobals: { theme: "light", language: "en" },
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: {
        icon: "contrast",
        items: ["light", "dark"],
        dynamicTitle: true,
      },
    },
    language: {
      description: "Language",
      toolbar: {
        icon: "globe",
        items: LANGUAGE_CODES.map((code) => ({
          value: code,
          title: LANGUAGES[code].name,
        })),
        dynamicTitle: true,
      },
    },
  },
  // Accessibility violations fail the story tests
  parameters: { a11y: { test: "error" } },
};

export default preview;
