// Animated images: telling them apart, and writing animated WebP.
// https://developers.google.com/speed/webp/docs/riff_container

const text = (bytes: Uint8Array, start: number, length = 4) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

/** The type of a GIF, WebP or PNG that holds more than one frame. */
export function animatedType(bytes: Uint8Array) {
  if (text(bytes, 0, 3) === "GIF") {
    return gifFrames(bytes) > 1 ? "image/gif" : undefined;
  }
  if (text(bytes, 0) === "RIFF" && text(bytes, 8) === "WEBP") {
    const animated = text(bytes, 12) === "VP8X" && bytes[20] & 2;
    return animated ? "image/webp" : undefined;
  }
  if (text(bytes, 1, 3) === "PNG") {
    // An animated PNG declares itself before the image data
    const view = new DataView(bytes.buffer, bytes.byteOffset);
    for (let at = 8; at + 8 <= bytes.length; at += 12 + view.getUint32(at)) {
      const type = text(bytes, at + 4);
      if (type === "acTL") return "image/png";
      if (type === "IDAT") break;
    }
  }
}

/** Count a GIF's frames, stopping at two. */
function gifFrames(bytes: Uint8Array) {
  const table = (flags: number) => (flags & 0x80 ? 3 * (2 << (flags & 7)) : 0);
  // Data comes in blocks, each led by its length, ending with a zero
  const skip = (at: number) => {
    while (bytes[at]) at += bytes[at] + 1;
    return at + 1;
  };
  let at = 13 + table(bytes[10]);
  let frames = 0;
  while (at < bytes.length && frames < 2) {
    if (bytes[at] === 0x21) at = skip(at + 2);
    else if (bytes[at] === 0x2c) {
      frames++;
      at = skip(at + 10 + table(bytes[at + 9]) + 1);
    } else break;
  }
  return frames;
}

export interface Frame {
  /** A still WebP of the whole canvas */
  webp: Uint8Array;
  /** Milliseconds */
  duration: number;
}

const little = (value: number, size: number) =>
  Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 0xff);

/** A RIFF chunk, padded to an even length. */
function chunk(type: string, ...parts: (Uint8Array | number[])[]) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(8 + size + (size % 2));
  out.set([...type].map((c) => c.charCodeAt(0)));
  out.set(little(size, 4), 4);
  let at = 8;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The image data chunks of a still WebP, without its container. */
function imageChunks(webp: Uint8Array) {
  const chunks: Uint8Array[] = [];
  const view = new DataView(webp.buffer, webp.byteOffset);
  for (let at = 12; at + 8 <= webp.length;) {
    const size = view.getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    if (["ALPH", "VP8 ", "VP8L"].includes(text(webp, at))) {
      chunks.push(webp.subarray(at, end));
    }
    at = end;
  }
  return chunks;
}

/** Join full-size frames into an animated WebP. `plays` 0 repeats for ever. */
export function animatedWebp(
  frames: Frame[],
  { width, height, plays }: { width: number; height: number; plays: number },
) {
  const size = [...little(width - 1, 3), ...little(height - 1, 3)];
  const body = [
    // Flags: animation and transparency
    chunk("VP8X", [0x12, 0, 0, 0], size),
    chunk("ANIM", [0, 0, 0, 0], little(plays, 2)),
    ...frames.map(({ webp, duration }) =>
      chunk(
        "ANMF",
        [0, 0, 0, 0, 0, 0],
        size,
        // 2: replace the canvas rather than blend over the last frame
        [...little(duration, 3), 2],
        ...imageChunks(webp),
      ),
    ),
  ];
  const length = body.reduce((sum, part) => sum + part.length, 4);
  return new Blob(
    [
      new Uint8Array([
        ...[..."RIFF"].map((c) => c.charCodeAt(0)),
        ...little(length, 4),
        ...[..."WEBP"].map((c) => c.charCodeAt(0)),
      ]),
      ...body,
    ],
    { type: "image/webp" },
  );
}
