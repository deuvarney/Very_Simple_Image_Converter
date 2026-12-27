import { expect, it } from "vitest";
import { animatedType, animatedWebp } from "./animation";
import { gif } from "./gifFixture";

const ascii = (value: string) => [...value].map((c) => c.charCodeAt(0));

it("tells animated images from still ones", () => {
  expect(animatedType(gif([[255, 0, 0]]))).toBeUndefined();
  expect(
    animatedType(
      gif([
        [255, 0, 0],
        [0, 0, 255],
      ]),
    ),
  ).toBe("image/gif");
  const webp = (flags: number) =>
    new Uint8Array([...ascii("RIFF0000WEBPVP8X0000"), flags]);
  expect(animatedType(webp(2))).toBe("image/webp");
  expect(animatedType(webp(0))).toBeUndefined();
  const png = (type: string) =>
    new Uint8Array([...ascii("\x89PNG\r\n\x1a\n"), 0, 0, 0, 0, ...ascii(type)]);
  expect(animatedType(png("acTL"))).toBe("image/png");
  expect(animatedType(png("IDAT"))).toBeUndefined();
});

it("wraps still frames into an animation", async () => {
  // A still WebP holding three bytes of image data, so it needs padding
  const still = new Uint8Array([
    ...ascii("RIFF0000WEBPVP8L"),
    3,
    0,
    0,
    0,
    1,
    2,
    3,
    0,
  ]);
  const blob = animatedWebp(
    [
      { webp: still, duration: 100 },
      { webp: still, duration: 250 },
    ],
    { width: 8, height: 4, plays: 0 },
  );
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  expect(view.getUint32(4, true)).toBe(bytes.length - 8);
  expect(animatedType(bytes)).toBe("image/webp");
  const file = String.fromCharCode(...bytes);
  expect(file.match(/ANMF/g)).toHaveLength(2);
  expect(file.match(/VP8L/g)).toHaveLength(2);
});
