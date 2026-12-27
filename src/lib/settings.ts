import {
  ALL_FORMATS,
  DEFAULT_SETTINGS,
  MAX_SIDES,
  ROTATIONS,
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
  const { quality, maxSide, rotate, flip, background, lossless, targetKB } =
    value;
  return {
    formats: formats.length ? formats : DEFAULT_SETTINGS.formats,
    quality:
      typeof quality === "number" && quality >= 10 && quality <= 100
        ? Math.round(quality)
        : DEFAULT_SETTINGS.quality,
    maxSide: MAX_SIDES.includes(maxSide!) ? maxSide! : DEFAULT_SETTINGS.maxSide,
    rotate: ROTATIONS.includes(rotate!) ? rotate! : DEFAULT_SETTINGS.rotate,
    flip: flip === true,
    background: /^#[0-9a-f]{6}$/i.test(String(background))
      ? background!
      : DEFAULT_SETTINGS.background,
    lossless: lossless === true,
    targetKB:
      typeof targetKB === "number" && targetKB > 0 && targetKB <= 100000
        ? Math.round(targetKB)
        : DEFAULT_SETTINGS.targetKB,
  };
}

export const isDefault = (settings: Settings) =>
  (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).every(
    (key) =>
      // The order formats were ticked in does not matter
      String([settings[key]].flat().sort()) ===
      String([DEFAULT_SETTINGS[key]].flat().sort()),
  );
