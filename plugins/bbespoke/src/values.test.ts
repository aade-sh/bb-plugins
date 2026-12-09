import assert from "node:assert/strict";
import test from "node:test";
import { clamp, oneOf } from "./values.ts";

test("oneOf keeps a listed value and falls back for anything else", () => {
  const sizes = ["13", "14"] as const;
  assert.equal(oneOf(sizes, "13", "14"), "13");
  assert.equal(oneOf(sizes, 13, "14"), "14");
  assert.equal(oneOf(sizes, undefined, "14"), "14");
});

test("clamp keeps a number between its limits", () => {
  assert.equal(clamp(5, 1, 10), 5);
  assert.equal(clamp(-3, 1, 10), 1);
  assert.equal(clamp(42, 1, 10), 10);
});
