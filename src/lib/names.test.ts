import { expect, it } from "vitest";
import { fileName } from "./names";

const values = { name: "cat", width: 640, height: 480, n: 2 };

it("fills in a file name pattern", () => {
  expect(fileName("{n}-{name}_{width}x{height}", values)).toBe("2-cat_640x480");
  expect(fileName("{unknown}", values)).toBe("{unknown}");
});

it("never produces an unusable name", () => {
  expect(fileName("a/b:c", values)).toBe("a-b-c");
  expect(fileName("   ", values)).toBe("cat");
});
