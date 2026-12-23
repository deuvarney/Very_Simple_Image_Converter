import { describe, expect, it } from "vitest";
import { isSupported } from "./formats";
import { languagePath, matchLanguage, pathLanguage } from "./languages";
import { isLargeBatch } from "./limits";
import { uniqueName } from "./names";

describe("uniqueName", () => {
  it("drops only the extension, and numbers repeats", () => {
    const taken = new Set<string>();
    expect(uniqueName("photo.2026.final.png", taken)).toBe("photo.2026.final");
    expect(uniqueName("photo.2026.final.jpg", taken)).toBe(
      "photo.2026.final (2)",
    );
    expect(uniqueName(".hidden", taken)).toBe(".hidden");
  });
});

it("recognizes files by type, or by name when the type is empty", () => {
  expect(isSupported({ name: "a", type: "image/png" })).toBe(true);
  expect(isSupported({ name: "IMG.HEIC", type: "" })).toBe(true);
  expect(isSupported({ name: "a.txt", type: "text/plain" })).toBe(false);
});

it("warns about large batches by count or total size", () => {
  const files = (count: number, size: number) => Array(count).fill({ size });
  expect(isLargeBatch(files(100, 1))).toBe(false);
  expect(isLargeBatch(files(101, 1))).toBe(true);
  expect(isLargeBatch(files(2, 200 * 1024 * 1024))).toBe(true);
});

it("maps languages to paths and tags", () => {
  expect(languagePath("en")).toBe("/");
  expect(languagePath("fr")).toBe("/fr/");
  expect(pathLanguage("/Very_Simple_Image_Converter/fr/")).toBe("fr");
  expect(pathLanguage("/Very_Simple_Image_Converter/")).toBeUndefined();
  expect(matchLanguage(["sv-SE", "pt-PT"])).toBe("pt");
});
