export const FORMATS = {
  webp: { label: "WEBP", mime: "image/webp", extension: "webp" },
  png: { label: "PNG", mime: "image/png", extension: "png" },
  jpeg: { label: "JPEG", mime: "image/jpeg", extension: "jpg" },
} as const;

export type Format = keyof typeof FORMATS;

export const ALL_FORMATS = Object.keys(FORMATS) as Format[];

export const INPUT_TYPES: string[] = ["image/webp", "image/png", "image/jpeg"];
