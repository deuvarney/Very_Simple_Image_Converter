import { FORMATS, type Format, type Settings } from "./formats";

export interface ConvertRequest {
  id: number;
  file: Blob;
  settings: Settings;
}

export interface ConvertResult {
  width: number;
  height: number;
  outputs: Partial<Record<Format, Blob>>;
}

export type ConvertResponse =
  | { id: number; result: ConvertResult }
  | { id: number; error: string };

async function encode(
  bitmap: ImageBitmap,
  format: Format,
  { width, height }: { width: number; height: number },
  quality: number,
) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d")!;
  if (format === "jpeg") {
    // JPEG has no transparency, so paint a white background first
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  const { mime } = FORMATS[format];
  const blob = await canvas.convertToBlob({
    type: mime,
    quality: quality / 100,
  });
  // Browsers silently fall back to PNG for types they cannot encode
  return blob.type === mime ? blob : undefined;
}

/** Shrink to fit within maxSide, keeping the aspect ratio. Never enlarges. */
function fit({ width, height }: ImageBitmap, maxSide: number) {
  const scale = maxSide ? Math.min(1, maxSide / Math.max(width, height)) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function convert({ file, settings }: ConvertRequest) {
  const bitmap = await createImageBitmap(file);
  try {
    const size = fit(bitmap, settings.maxSide);
    const result: ConvertResult = { ...size, outputs: {} };
    for (const format of settings.formats) {
      result.outputs[format] = await encode(
        bitmap,
        format,
        size,
        settings.quality,
      );
    }
    return result;
  } finally {
    bitmap.close();
  }
}

// One image at a time, to keep memory use down on large batches
let queue = Promise.resolve();

self.onmessage = ({ data }: MessageEvent<ConvertRequest>) => {
  queue = queue.then(async () => {
    let response: ConvertResponse;
    try {
      response = { id: data.id, result: await convert(data) };
    } catch (error) {
      response = { id: data.id, error: String(error) };
    }
    self.postMessage(response);
  });
};
