import type { Locale } from "antd/es/locale";
import type { Language } from "@/lib/languages";
import type { Messages } from "./load";

/** Everything needed to show one language. Plain data, so a page can send it. */
export interface Bundle {
  language: Language;
  messages: Messages;
  antd: Locale;
}
