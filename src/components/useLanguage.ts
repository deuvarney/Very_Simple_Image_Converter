import { useSyncExternalStore } from "react";
import {
  LANGUAGE_KEY,
  languagePath,
  matchLanguage,
  pathLanguage,
  type Language,
} from "@/lib/languages";

const listeners = new Set<() => void>();
// Holds the choice for this visit, even where storage is blocked
let chosen: Language | undefined;

/**
 * A choice made here, then the page's own address, then ?lang=, then a saved
 * choice, then the browser's preference.
 */
function read(): Language {
  if (chosen) return chosen;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
  } catch {}
  const linked = new URLSearchParams(window.location.search).get("lang");
  return (
    pathLanguage(window.location.pathname) ??
    matchLanguage([linked, saved, ...navigator.languages]) ??
    "en"
  );
}

function subscribe(listener: () => void) {
  // Another tab changed the setting
  const onStorage = () => {
    chosen = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  window.addEventListener("languagechange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("languagechange", listener);
  };
}

function setLanguage(language: Language) {
  chosen = language;
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {}
  // Move to that language's address without reloading, so images are kept. A
  // ?lang= left in place would win again on reload.
  const url = new URL(window.location.href);
  url.pathname = `${process.env.NEXT_PUBLIC_BASE_PATH}${languagePath(language)}`;
  url.searchParams.delete("lang");
  window.history.replaceState(window.history.state, "", url);
  listeners.forEach((listener) => listener());
}

export function useLanguage(initial: Language) {
  // What the exported HTML for this page was rendered in
  const language = useSyncExternalStore(subscribe, read, () => initial);
  return { language, setLanguage };
}
