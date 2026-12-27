import { animatedWebp, type Frame } from "./animation";

/** Longer than any GIF delay that browsers treat as "as fast as possible". */
const SHORTEST = 20;

export const canReadFrames = () => typeof ImageDecoder !== "undefined";

/**
 * Re-encode every frame and join them. The browser composes each frame for us,
 * and only one is held uncompressed at a time.
 */
export async function convertAnimation(
  data: Uint8Array<ArrayBuffer>,
  type: string,
  encodeFrame: (bitmap: ImageBitmap) => Promise<Blob>,
  size: { width: number; height: number },
) {
  const decoder = new ImageDecoder({ data, type });
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const { frameCount, repetitionCount } = decoder.tracks.selectedTrack!;
    const frames: Frame[] = [];
    for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) {
      const { image } = await decoder.decode({ frameIndex });
      const duration = Math.round((image.duration ?? 0) / 1000);
      const bitmap = await createImageBitmap(image);
      image.close();
      const webp = await encodeFrame(bitmap);
      bitmap.close();
      frames.push({
        webp: new Uint8Array(await webp.arrayBuffer()),
        // Browsers show such frames for 100ms
        duration: duration < SHORTEST ? 100 : duration,
      });
    }
    // The file counts repeats after the first play; WebP counts plays
    const plays = repetitionCount === Infinity ? 0 : repetitionCount + 1;
    return animatedWebp(frames, { ...size, plays });
  } finally {
    decoder.close();
  }
}
