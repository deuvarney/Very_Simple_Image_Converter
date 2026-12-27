import { useSyncExternalStore } from "react";
import { DEFAULT_PATTERN } from "@/lib/names";

const KEY = "image-converter-file-name";
const listeners = new Set<() => void>();
// Holds the choice for this visit, even where storage is blocked
let chosen: string | undefined;

function read() {
  if (chosen !== undefined) return chosen;
  try {
    return localStorage.getItem(KEY) ?? DEFAULT_PATTERN;
  } catch {
    return DEFAULT_PATTERN;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setPattern(pattern: string) {
  chosen = pattern || DEFAULT_PATTERN;
  try {
    localStorage.setItem(KEY, chosen);
  } catch {}
  listeners.forEach((listener) => listener());
}

/** The pattern for download names. It changes no conversion. */
export function usePattern() {
  const pattern = useSyncExternalStore(subscribe, read, () => DEFAULT_PATTERN);
  return [pattern, setPattern] as const;
}
