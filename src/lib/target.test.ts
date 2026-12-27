import { expect, it, vi } from "vitest";
import { encodeWithin } from "./target";

// A file of 100 bytes for each point of quality
const encoder = () =>
  vi.fn(async (quality: number) => new Blob([new Uint8Array(quality * 100)]));

it("keeps the chosen quality when it already fits, or there is no target", async () => {
  for (const target of [0, 9000]) {
    const encode = encoder();
    const { blob } = await encodeWithin(encode, 80, target);
    expect(blob.size).toBe(8000);
    expect(encode).toHaveBeenCalledOnce();
  }
});

it("finds the highest quality that fits", async () => {
  const { blob, over } = await encodeWithin(encoder(), 80, 4250);
  expect([blob.size, over]).toEqual([4200, false]);
});

it("returns the smallest attempt when nothing fits", async () => {
  const { blob, over } = await encodeWithin(encoder(), 80, 500);
  expect([blob.size, over]).toEqual([1000, true]);
});
