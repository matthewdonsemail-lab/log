import { describe, expect, test } from "bun:test";
import { sidesToAdd, tilesOf, wordsOf } from "./helpers/index.ts";
import { MAX_TILES } from "./types.ts";

describe("the words in a picture are read at full size", () => {
  test("a one-line strip gets edges, a normal picture none", () => {
    expect(sidesToAdd(945, 64)).toEqual([0, 0, 204, 205]);
    expect(sidesToAdd(1200, 800)).toEqual([0, 0, 0, 0]);
  });

  test("a big picture is read in overlapping pieces that cover it, a small one whole", () => {
    expect(tilesOf(829, 142).boxes).toHaveLength(1);
    for (const [w, h] of [[2160, 2880], [1920, 1080], [3840, 2160], [600, 9000]] as const) {
      const { width, height, boxes } = tilesOf(w, h);
      expect(boxes.length).toBeLessThanOrEqual(MAX_TILES);
      expect(Math.max(...boxes.map((b) => b.right))).toBe(width - 1);
      expect(Math.max(...boxes.map((b) => b.bottom))).toBe(height - 1);
    }
  });

  test("pieces with no words say nothing and a line read twice is kept once", () => {
    expect(wordsOf(["NONE", "Something went wrong\nVersion: 2.5.1", "Something went wrong.\nRestart"])).toBe("Something went wrong / Version: 2.5.1 / Restart");
    expect(wordsOf(["NONE"])).toBe("");
  });
});
