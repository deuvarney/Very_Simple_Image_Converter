/** Codecs that are downloaded only when first needed. */
export type Codec = "avif" | "webp" | "heic";

/** A codec could not be loaded, usually because the device is offline. */
export class CodecError extends Error {
  constructor(readonly codec: Codec) {
    super(`Could not load the ${codec} codec`);
  }
}

export async function loadCodec<T>(codec: Codec, load: () => Promise<T>) {
  try {
    return await load();
  } catch {
    throw new CodecError(codec);
  }
}
