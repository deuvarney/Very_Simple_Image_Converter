import { canReadFrames, convertAnimation } from "./animate";
import { animatedType } from "./animation";
import { CodecError, type Codec } from "./codec";
import { decode } from "./decode";
import { encode } from "./encode";
import { encodeWithin } from "./target";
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
  /** Formats that could not be made as small as asked */
  overTarget: Format[];
  /**
   * For an animated source: whether the WebP keeps the animation, could if it
   * were asked for, or cannot in this browser
   */
  animation?: "kept" | "available" | "unsupported";
}

export type ConvertResponse =
  | { id: number; result: ConvertResult }
  | { id: number; error: string; codec?: Codec };

function render(
  bitmap: ImageBitmap,
  format: Format,
  { width, height }: { width: number; height: number },
  { rotate, flip, background }: Settings,
) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d")!;
  if (format === "jpeg") {
    // JPEG has no transparency, so paint behind the image first
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = "high";
  context.translate(width / 2, height / 2);
  context.rotate((rotate * Math.PI) / 180);
  if (flip) context.scale(-1, 1);
  // A quarter turn swaps the sides of what is drawn
  const [w, h] = rotate % 180 ? [height, width] : [width, height];
  context.drawImage(bitmap, -w / 2, -h / 2, w, h);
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
    const fitted = fit(bitmap, settings.maxSide);
    const size =
      settings.rotate % 180
        ? { width: fitted.height, height: fitted.width }
        : fitted;
    const result: ConvertResult = {
      ...size,
      outputs: {},
      missing: [],
      overTarget: [],
    };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const animated = animatedType(bytes);
    if (animated) {
      result.animation = !canReadFrames()
        ? "unsupported"
        : settings.formats.includes("webp")
          ? "kept"
          : "available";
    }
    for (const format of settings.formats) {
      try {
        if (format === "webp" && result.animation === "kept") {
          const blob = await convertAnimation(
            bytes,
            animated!,
            (frame) =>
              encode(
                render(frame, format, size, settings),
                format,
                settings.quality,
                settings.lossless,
              ),
            size,
          );
          result.outputs.webp = blob;
          const limit = settings.targetKB * 1024;
          if (limit && blob.size > limit) result.overTarget.push(format);
          continue;
        }
        const canvas = render(bitmap, format, size, settings);
        const write = (quality: number) =>
          encode(canvas, format, quality, settings.lossless);
        // PNG, ICO and lossless WebP have no quality to give up
        const fixed =
          format === "png" ||
          format === "ico" ||
          (format === "webp" && settings.lossless);
        const { blob, over } = await encodeWithin(
          write,
          settings.quality,
          fixed ? 0 : settings.targetKB * 1024,
        );
        result.outputs[format] = blob;
        if (over) result.overTarget.push(format);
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
