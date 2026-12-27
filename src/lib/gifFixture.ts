/** A tiny GIF for tests, each frame one solid color. */
export function gif(frames: [number, number, number][], width = 8, height = 8) {
  const word = (value: number) => [value & 0xff, value >> 8];
  const bytes = [
    ...[..."GIF89a"].map((c) => c.charCodeAt(0)),
    ...word(width),
    ...word(height),
    // A table of four colors
    0x81,
    0,
    0,
    ...[0, 1, 2, 3].flatMap((i) => frames[i] ?? [0, 0, 0]),
  ];
  frames.forEach((_, color) => {
    // Show for 100ms, then the image
    bytes.push(0x21, 0xf9, 4, 0, ...word(10), 0, 0);
    bytes.push(0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0, 2);
    // Uncompressed LZW: clearing before every pixel keeps codes at 3 bits
    const codes = Array.from({ length: width * height }, () => [4, color]);
    let bits = 0;
    let count = 0;
    const data: number[] = [];
    for (const code of [...codes.flat(), 5]) {
      bits |= code << count;
      count += 3;
      for (; count >= 8; count -= 8, bits >>= 8) data.push(bits & 0xff);
    }
    if (count) data.push(bits);
    for (let at = 0; at < data.length; at += 255) {
      const block = data.slice(at, at + 255);
      bytes.push(block.length, ...block);
    }
    bytes.push(0);
  });
  return new Uint8Array([...bytes, 0x3b]);
}
