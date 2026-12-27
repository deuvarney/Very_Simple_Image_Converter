// Every language at once, for the server and Storybook. The app itself must not
// import this, or visitors would download all of them.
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
import ar from "@/messages/ar.json";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import hi from "@/messages/hi.json";
import ja from "@/messages/ja.json";
import pt from "@/messages/pt.json";
import ru from "@/messages/ru.json";
import zh from "@/messages/zh.json";
import type { Language } from "@/lib/languages";
import type { Bundle } from "./bundle";
import type { Messages } from "./load";

export const MESSAGES: Record<Language, Messages> = {
  en,
  zh,
  hi,
  es,
  fr,
  ar,
  pt,
  ru,
  ja,
  de,
};

const ANTD = {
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

export const bundleFor = (language: Language): Bundle => ({
  language,
  messages: MESSAGES[language],
  antd: ANTD[language],
});
