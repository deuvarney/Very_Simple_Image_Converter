import { expect, it } from "vitest";
import { sizeChange } from "./sizes";

it("says whether a file grew or shrank, and by how much", () => {
  expect(sizeChange(200, 50)).toEqual({ kind: "smaller", ratio: 0.75 });
  expect(sizeChange(100, 250)).toEqual({ kind: "larger", ratio: 1.5 });
  expect(sizeChange(1000, 1001).kind).toBe("same");
  expect(sizeChange(0, 10).kind).toBe("same");
});
