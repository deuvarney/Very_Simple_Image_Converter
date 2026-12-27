export const FORMATS = {
  webp: { label: "WEBP", mime: "image/webp", extension: "webp" },
  png: { label: "PNG", mime: "image/png", extension: "png" },
  jpeg: { label: "JPEG", mime: "image/jpeg", extension: "jpg" },
  avif: { label: "AVIF", mime: "image/avif", extension: "avif" },
  ico: { label: "ICO", mime: "image/x-icon", extension: "ico" },
} as const;

export type Format = keyof typeof FORMATS;

export const ALL_FORMATS = Object.keys(FORMATS) as Format[];

export interface Settings {
  formats: Format[];
  /** 1–100, used by the lossy formats */
  quality: number;
  /** Longest side of the output in pixels; 0 keeps the original size */
  maxSide: number;
  /** Degrees clockwise */
  rotate: number;
  /** Mirror left to right, before rotating */
  flip: boolean;
  /** Fills transparent areas in JPEG, which has no transparency */
  background: string;
  /** WebP without loss of detail */
  lossless: boolean;
  /** Largest wanted size for lossy formats, in kB; 0 for no limit */
  targetKB: number;
}

/** The choices offered for the longest side. */
export const MAX_SIDES = [0, 3840, 1920, 1280, 640];

export const ROTATIONS = [0, 90, 180, 270];

export const DEFAULT_SETTINGS: Settings = {
  // AVIF is slow to encode, so it is opt-in
  formats: ["webp", "png", "jpeg"],
  quality: 85,
  maxSide: 0,
  rotate: 0,
  flip: false,
  background: "#ffffff",
  lossless: false,
  targetKB: 0,
};

const INPUT_TYPES = [
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/avif",
  "image/heic",
  "image/heif",
  "image/gif",
  "image/bmp",
  "image/x-ms-bmp",
  "image/svg+xml",
];

// Many browsers leave the MIME type of HEIC files empty, so check names too
const INPUT_EXTENSIONS = [".heic", ".heif", ".avif", ".gif", ".bmp", ".svg"];

export const ACCEPT = [...INPUT_TYPES, ...INPUT_EXTENSIONS].join(",");

export const isSupported = ({ name, type }: { name: string; type: string }) =>
  INPUT_TYPES.includes(type) ||
  INPUT_EXTENSIONS.some((extension) => name.toLowerCase().endsWith(extension));
