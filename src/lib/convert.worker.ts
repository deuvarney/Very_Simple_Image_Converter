import { FORMATS, type Format } from "./formats";

export interface ConvertRequest {
  id: number;
  file: Blob;
  formats: Format[];
}

export interface ConvertResult {
  width: number;
  height: number;
  outputs: Partial<Record<Format, Blob>>;
}

export type ConvertResponse =
  | { id: number; result: ConvertResult }
  | { id: number; error: string };

async function encode(bitmap: ImageBitmap, format: Format) {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d")!;
  if (format === "jpeg") {
    // JPEG has no transparency, so paint a white background first
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0);
  const { mime } = FORMATS[format];
  const blob = await canvas.convertToBlob({ type: mime });
  // Browsers silently fall back to PNG for types they cannot encode
  return blob.type === mime ? blob : undefined;
}

async function convert({ file, formats }: ConvertRequest) {
  const bitmap = await createImageBitmap(file);
  try {
    const result: ConvertResult = {
      width: bitmap.width,
      height: bitmap.height,
      outputs: {},
    };
    for (const format of formats) {
      result.outputs[format] = await encode(bitmap, format);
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
      response = { id: data.id, error: String(error) };
    }
    self.postMessage(response);
  });
};
