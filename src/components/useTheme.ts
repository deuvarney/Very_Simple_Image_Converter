import { useEffect, useSyncExternalStore } from "react";
import { THEME_KEY, type ThemePreference } from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();
// Holds the choice for this visit, even where storage is blocked
let chosen: ThemePreference | undefined;

function readPreference(): ThemePreference {
  if (chosen) return chosen;
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "system";
}

function subscribe(listener: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  // Another tab changed the setting
  const onStorage = () => {
    chosen = undefined;
    listener();
  };
  listeners.add(listener);
  query.addEventListener("change", listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", listener);
    window.removeEventListener("storage", onStorage);
  };
}

function setPreference(preference: ThemePreference) {
  chosen = preference;
  try {
    localStorage.setItem(THEME_KEY, preference);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function useTheme() {
  const preference = useSyncExternalStore(
    subscribe,
    readPreference,
    () => "system" as const,
  );
  const isDark = useSyncExternalStore(
    subscribe,
    () => {
      const current = readPreference();
      return current === "system"
        ? window.matchMedia(DARK_QUERY).matches
        : current === "dark";
    },
    () => false,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    delete document.documentElement.dataset.pending;
  }, [isDark]);

  return { preference, isDark, setPreference };
}
