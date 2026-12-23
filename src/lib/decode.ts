import { loadCodec } from "./codec";

/** Decode natively where possible, falling back to libheif for HEIC. */
export async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isHeif(bytes)) throw error;
    return decodeHeif(bytes);
  }
}

/** HEIF files start with an "ftyp" box naming one of these brands. */
function isHeif(bytes: Uint8Array) {
  const header = String.fromCharCode(...bytes.subarray(4, 12));
  return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(header);
}

async function decodeHeif(bytes: Uint8Array) {
  const { default: libheif } = await loadCodec(
    "heic",
    () => import("libheif-js/wasm-bundle"),
  );
  const images = new libheif.HeifDecoder().decode(bytes);
  if (!images.length) throw new Error("No image found in HEIF file");
  try {
    const [image] = images;
    const pixels = new ImageData(image.get_width(), image.get_height());
    await new Promise<void>((resolve, reject) =>
      image.display(pixels, (result) =>
        result ? resolve() : reject(new Error("Could not decode HEIF")),
      ),
    );
    return await createImageBitmap(pixels);
  } finally {
    images.forEach((image) => image.free());
  }
}
