import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./formats";
import { isDefault, parseSettings } from "./settings";

describe("saved settings", () => {
  it("are restored", () => {
    const saved = {
      ...DEFAULT_SETTINGS,
      formats: ["avif"],
      quality: 40,
      maxSide: 640,
      rotate: 90,
      flip: true,
      background: "#000000",
      lossless: true,
      targetKB: 200,
    };
    expect(parseSettings(JSON.stringify(saved))).toEqual(saved);
    expect(isDefault(parseSettings(JSON.stringify(saved)))).toBe(false);
  });

  it.each([null, "not json", "null", "{}", '{"formats":["bmp"]}'])(
    "fall back to the defaults for %s",
    (saved) => expect(isDefault(parseSettings(saved))).toBe(true),
  );

  it("drop values that are no longer allowed", () => {
    expect(
      parseSettings('{"formats":["png","tiff"],"quality":500,"maxSide":7}'),
    ).toEqual({ ...DEFAULT_SETTINGS, formats: ["png"] });
  });
});
