/** The sizes Windows and browsers ask favicons for. */
const SIZES = [16, 32, 48, 256];

/** An .ico holding a square PNG for each size up to that of the source. */
export async function encodeIco(source: OffscreenCanvas) {
  const longest = Math.max(source.width, source.height);
  const sizes = SIZES.filter((size) => size === 16 || size <= longest);

  const images = await Promise.all(
    sizes.map(async (size) => {
      const canvas = new OffscreenCanvas(size, size);
      const context = canvas.getContext("2d")!;
      const scale = size / longest;
      const width = source.width * scale;
      const height = source.height * scale;
      context.imageSmoothingQuality = "high";
      // Centre non-square images on a transparent background
      context.drawImage(
        source,
        (size - width) / 2,
        (size - height) / 2,
        width,
        height,
      );
      const png = await canvas.convertToBlob({ type: "image/png" });
      return { size, png };
    }),
  );

  // A 6 byte header, then a 16 byte directory entry for each image
  const header = new DataView(new ArrayBuffer(6 + 16 * images.length));
  header.setUint16(2, 1, true); // type: icon
  header.setUint16(4, images.length, true);

  let offset = header.byteLength;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    header.setUint8(entry, size % 256); // 0 means 256
    header.setUint8(entry + 1, size % 256);
    header.setUint16(entry + 4, 1, true); // colour planes
    header.setUint16(entry + 6, 32, true); // bits per pixel
    header.setUint32(entry + 8, png.size, true);
    header.setUint32(entry + 12, offset, true);
    offset += png.size;
  });

  return new Blob([header.buffer, ...images.map(({ png }) => png)], {
    type: "image/x-icon",
  });
}
