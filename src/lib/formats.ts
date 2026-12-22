export const FORMATS = {
  webp: { label: "WEBP", mime: "image/webp", extension: "webp" },
  png: { label: "PNG", mime: "image/png", extension: "png" },
  jpeg: { label: "JPEG", mime: "image/jpeg", extension: "jpg" },
} as const;

export type Format = keyof typeof FORMATS;

export const ALL_FORMATS = Object.keys(FORMATS) as Format[];

export interface Settings {
  formats: Format[];
  /** 1–100, used by the lossy formats */
  quality: number;
  /** Longest side of the output in pixels; 0 keeps the original size */
  maxSide: number;
}

export const DEFAULT_SETTINGS: Settings = {
  formats: ALL_FORMATS,
  quality: 85,
  maxSide: 0,
};

export const INPUT_TYPES: string[] = ["image/webp", "image/png", "image/jpeg"];
