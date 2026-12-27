export const isSvg = ({ name, type }: { name: string; type: string }) =>
  type === "image/svg+xml" || name.toLowerCase().endsWith(".svg");

/** Used when an SVG declares no size of its own. */
const FALLBACK_SIDE = 1024;

/**
 * Draw an SVG to PNG. Workers cannot decode SVG, so this runs on the page.
 * Loaded as an image, an SVG cannot run scripts or fetch anything.
 */
export async function rasterizeSvg(file: Blob, maxSide: number) {
  const url = URL.createObjectURL(new Blob([file], { type: "image/svg+xml" }));
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();

    const width = image.naturalWidth || FALLBACK_SIDE;
    const height = image.naturalHeight || FALLBACK_SIDE;
    // Vector art can be drawn at any size, so honor a chosen size either way
    const scale = maxSide ? maxSide / Math.max(width, height) : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) =>
        blob ? resolve(blob) : reject(new Error("Could not draw the SVG")),
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
