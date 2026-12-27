import { loadCodec } from "./codec";
import { FORMATS, type Format } from "./formats";
import { encodeIco } from "./ico";

/**
 * Uses the single-threaded codec directly. The package's own entry point also
 * pulls in a multithreaded build, which makes `next build` hang, and GitHub
 * Pages lacks the headers that build needs anyway.
 */
let avifCodec: ReturnType<typeof loadAvif> | undefined;

async function loadAvif() {
  const [{ default: factory }, { defaultOptions }] = await Promise.all([
    import("@jsquash/avif/codec/enc/avif_enc.js"),
    import("@jsquash/avif/meta.js"),
  ]);
  return { codec: await factory({ noInitialRun: true }), defaultOptions };
}

async function encodeAvif(pixels: ImageData, quality: number) {
  // Load once. After a failed download the worker is replaced, so it can retry.
  avifCodec ??= loadAvif();
  const { codec, defaultOptions } = await loadCodec("avif", () => avifCodec!);
  const output = codec.encode(
    new Uint8Array(pixels.data.buffer),
    pixels.width,
    pixels.height,
    { ...defaultOptions, quality, speed: 8 },
  );
  if (!output) throw new Error("AVIF encoding failed");
  return new Uint8Array(output);
}

/**
 * Encode with the browser where it can, otherwise with WebAssembly: no browser
 * writes AVIF from a canvas, and Safari cannot write WebP.
 */
export async function encode(
  canvas: OffscreenCanvas,
  format: Format,
  quality: number,
  lossless = false,
) {
  if (format === "ico") return encodeIco(canvas);

  const type = FORMATS[format].mime;
  // Canvases cannot be asked for lossless WebP, so the codec writes that
  const exact = format === "webp" && lossless;
  if (format !== "avif" && !exact) {
    const blob = await canvas.convertToBlob({ type, quality: quality / 100 });
    // Browsers silently fall back to PNG for types they cannot encode
    if (blob.type === type) return blob;
  }

  const pixels = canvas
    .getContext("2d")!
    .getImageData(0, 0, canvas.width, canvas.height);

  if (format === "avif") {
    return new Blob([await encodeAvif(pixels, quality)], { type });
  }
  if (format === "webp") {
    const encodeWebp = await loadCodec("webp", async () => {
      const webp = await import("@jsquash/webp/encode");
      await webp.init();
      return webp.default;
    });
    return new Blob(
      [await encodeWebp(pixels, { quality, lossless: exact ? 1 : 0 })],
      { type },
    );
  }
  throw new Error(`This browser cannot encode ${type}`);
}
