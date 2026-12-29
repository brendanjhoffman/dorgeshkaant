import { expect, test } from "vitest";
import { pathColumns, placeOnPath } from "../lib/path";

test("the path starts bottom left and winds up to the top", () => {
  expect(pathColumns(100)).toBe(10);
  expect(placeOnPath(0, 100)).toEqual({ column: 0, row: 9 });
  expect(placeOnPath(9, 100)).toEqual({ column: 9, row: 9 });
  expect(placeOnPath(10, 100)).toEqual({ column: 9, row: 8 });
  expect(placeOnPath(99, 100)).toEqual({ column: 0, row: 0 });
});

test("at every length, each tile is next to the one before and on the board", () => {
  for (let length = 10; length <= 100; length++) {
    for (let i = 0; i < length; i++) {
      const here = placeOnPath(i, length);
      expect(here.row).toBeGreaterThanOrEqual(0);
      expect(here.column).toBeLessThan(pathColumns(length));
      if (i === 0) continue;
      const last = placeOnPath(i - 1, length);
      const steps =
        Math.abs(here.column - last.column) + Math.abs(here.row - last.row);
      expect(steps, `${i} of ${length}`).toBe(1);
    }
    expect(placeOnPath(length - 1, length).row).toBe(0);
  }
});
