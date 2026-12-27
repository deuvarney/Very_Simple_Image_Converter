/** The lowest quality worth using to get under a size. */
const FLOOR = 10;

/**
 * Encode at the chosen quality, then lower it only as far as needed to fit the
 * target. Returns the smallest attempt, marked `over`, if nothing fits.
 */
export async function encodeWithin(
  encode: (quality: number) => Promise<Blob>,
  quality: number,
  target: number,
) {
  let blob = await encode(quality);
  if (!target || blob.size <= target) return { blob, over: false };

  let best: Blob | undefined;
  let low = FLOOR;
  let high = quality - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const attempt = await encode(middle);
    if (attempt.size <= target) {
      best = attempt;
      low = middle + 1;
    } else {
      if (attempt.size < blob.size) blob = attempt;
      high = middle - 1;
    }
  }
  return best ? { blob: best, over: false } : { blob, over: true };
}
