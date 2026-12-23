import { CodecError, type Codec } from "./codec";
import { decode } from "./decode";
import { encode } from "./encode";
import type { Format, Settings } from "./formats";

export interface ConvertRequest {
  id: number;
  file: Blob;
  settings: Settings;
}

export interface ConvertResult {
  width: number;
  height: number;
  outputs: Partial<Record<Format, Blob>>;
  /** Formats skipped because their codec could not be downloaded */
  missing: Format[];
}

export type ConvertResponse =
  | { id: number; result: ConvertResult }
  | { id: number; error: string; codec?: Codec };

function render(
  bitmap: ImageBitmap,
  format: Format,
  { width, height }: { width: number; height: number },
) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d")!;
  if (format === "jpeg") {
    // JPEG has no transparency, so paint a white background first
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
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
  const bitmap = await decode(file);
  try {
    const size = fit(bitmap, settings.maxSide);
    const result: ConvertResult = { ...size, outputs: {}, missing: [] };
    for (const format of settings.formats) {
      try {
        result.outputs[format] = await encode(
          render(bitmap, format, size),
          format,
          settings.quality,
        );
      } catch (error) {
        // The other formats are still worth having
        if (!(error instanceof CodecError)) throw error;
        result.missing.push(format);
      }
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
      response = {
        id: data.id,
        error: String(error),
        codec: error instanceof CodecError ? error.codec : undefined,
      };
    }
    self.postMessage(response);
  });
};
