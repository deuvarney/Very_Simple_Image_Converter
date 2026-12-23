import { useSyncExternalStore } from "react";
import { LANGUAGE_KEY, matchLanguage, type Language } from "@/lib/languages";

const listeners = new Set<() => void>();
// Holds the choice for this visit, even where storage is blocked
let chosen: Language | undefined;

/** A choice made here, then ?lang=, then a saved one, then the browser's. */
function read(): Language {
  if (chosen) return chosen;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
  } catch {}
  const linked = new URLSearchParams(window.location.search).get("lang");
  return matchLanguage([linked, saved, ...navigator.languages]) ?? "en";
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
  // Otherwise a ?lang= link would win again on reload
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  window.history.replaceState(window.history.state, "", url);
  listeners.forEach((listener) => listener());
}

export function useLanguage() {
  // The exported HTML is English
  const language = useSyncExternalStore(subscribe, read, () => "en" as const);
  return { language, setLanguage };
}
