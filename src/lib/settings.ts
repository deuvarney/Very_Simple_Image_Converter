import {
  ALL_FORMATS,
  DEFAULT_SETTINGS,
  MAX_SIDES,
  type Settings,
} from "./formats";

// Prefixed because every project on a github.io user site shares one origin
export const SETTINGS_KEY = "image-converter-settings";

/** Saved settings, keeping only what is still valid; defaults for the rest. */
export function parseSettings(saved: string | null): Settings {
  let value: Partial<Settings> = {};
  try {
    value = JSON.parse(saved ?? "null") ?? {};
  } catch {}

  const formats = ALL_FORMATS.filter((format) =>
    Array.isArray(value.formats) ? value.formats.includes(format) : false,
  );
  const { quality, maxSide } = value;
  return {
    formats: formats.length ? formats : DEFAULT_SETTINGS.formats,
    quality:
      typeof quality === "number" && quality >= 10 && quality <= 100
        ? Math.round(quality)
        : DEFAULT_SETTINGS.quality,
    maxSide: MAX_SIDES.includes(maxSide!) ? maxSide! : DEFAULT_SETTINGS.maxSide,
  };
}

export const isDefault = ({ formats, quality, maxSide }: Settings) =>
  String([...formats].sort()) ===
    String([...DEFAULT_SETTINGS.formats].sort()) &&
  quality === DEFAULT_SETTINGS.quality &&
  maxSide === DEFAULT_SETTINGS.maxSide;
