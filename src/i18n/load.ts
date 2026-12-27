import type { Locale } from "antd/es/locale";
import type en from "@/messages/en.json";
import type { Language } from "@/lib/languages";
import type { Bundle } from "./bundle";

/** The shape every translation has to match. */
export type Messages = typeof en;

type Loader = () => Promise<[{ default: Messages }, { default: Locale }]>;

// Each language is its own download. The type makes a message missing from any
// of them a build error.
const LOADERS: Record<Language, Loader> = {
  en: () =>
    Promise.all([import("@/messages/en.json"), import("antd/locale/en_US")]),
  zh: () =>
    Promise.all([import("@/messages/zh.json"), import("antd/locale/zh_CN")]),
  hi: () =>
    Promise.all([import("@/messages/hi.json"), import("antd/locale/hi_IN")]),
  es: () =>
    Promise.all([import("@/messages/es.json"), import("antd/locale/es_ES")]),
  fr: () =>
    Promise.all([import("@/messages/fr.json"), import("antd/locale/fr_FR")]),
  ar: () =>
    Promise.all([import("@/messages/ar.json"), import("antd/locale/ar_EG")]),
  pt: () =>
    Promise.all([import("@/messages/pt.json"), import("antd/locale/pt_BR")]),
  ru: () =>
    Promise.all([import("@/messages/ru.json"), import("antd/locale/ru_RU")]),
  ja: () =>
    Promise.all([import("@/messages/ja.json"), import("antd/locale/ja_JP")]),
  de: () =>
    Promise.all([import("@/messages/de.json"), import("antd/locale/de_DE")]),
};

export async function loadBundle(language: Language): Promise<Bundle> {
  const [messages, antd] = await LOADERS[language]();
  return { language, messages: messages.default, antd: antd.default };
}
