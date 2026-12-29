import { expect, test } from "vitest";
import { safeNext } from "../lib/safe-next";

test("keeps a path on this site", () => {
  expect(safeNext("/boards/abc?x=1")).toBe("/boards/abc?x=1");
});

test.each([
  null,
  "",
  "boards",
  "https://evil.example",
  "//evil.example",
  "/\\evil.example",
  "/\t/evil.example",
])("falls back to the boards page for %j", (next) => {
  expect(safeNext(next)).toBe("/boards");
});
