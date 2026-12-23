import type { Locale } from "antd/es/locale";
import arAntd from "antd/locale/ar_EG";
import deAntd from "antd/locale/de_DE";
import enAntd from "antd/locale/en_US";
import esAntd from "antd/locale/es_ES";
import frAntd from "antd/locale/fr_FR";
import hiAntd from "antd/locale/hi_IN";
import jaAntd from "antd/locale/ja_JP";
import ptAntd from "antd/locale/pt_BR";
import ruAntd from "antd/locale/ru_RU";
import zhAntd from "antd/locale/zh_CN";
import type { Language } from "@/lib/languages";
import type { MESSAGES } from "./messages";

/** Translations for the text built into the component library. */
export const ANTD_LOCALES: Record<Language, Locale> = {
  en: enAntd,
  zh: zhAntd,
  hi: hiAntd,
  es: esAntd,
  fr: frAntd,
  ar: arAntd,
  pt: ptAntd,
  ru: ruAntd,
  ja: jaAntd,
  de: deAntd,
};

declare module "use-intl" {
  interface AppConfig {
    Messages: (typeof MESSAGES)["en"];
  }
}
