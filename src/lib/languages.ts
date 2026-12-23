export const LANGUAGES = {
  en: { name: "English", locale: "en", dir: "ltr" },
  zh: { name: "简体中文", locale: "zh-CN", dir: "ltr" },
  hi: { name: "हिन्दी", locale: "hi-IN", dir: "ltr" },
  es: { name: "Español", locale: "es", dir: "ltr" },
  fr: { name: "Français", locale: "fr", dir: "ltr" },
  ar: { name: "العربية", locale: "ar", dir: "rtl" },
  pt: { name: "Português", locale: "pt-BR", dir: "ltr" },
  ru: { name: "Русский", locale: "ru", dir: "ltr" },
  ja: { name: "日本語", locale: "ja", dir: "ltr" },
  de: { name: "Deutsch", locale: "de", dir: "ltr" },
} as const;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as Language[];

// Prefixed because every project on a github.io user site shares one origin
export const LANGUAGE_KEY = "image-converter-language";

/** The first supported language from a list of tags such as "pt-PT". */
export function matchLanguage(tags: readonly (string | null | undefined)[]) {
  for (const tag of tags) {
    const code = tag?.toLowerCase().split("-")[0];
    const match = LANGUAGE_CODES.find((language) => language === code);
    if (match) return match;
  }
}
