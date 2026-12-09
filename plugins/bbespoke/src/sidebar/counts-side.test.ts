import assert from "node:assert/strict";
import test from "node:test";
import { parseCountsSide } from "./counts-side.ts";

test("the counts side reads left or right, and left for anything else", () => {
  assert.equal(parseCountsSide("right"), "right");
  assert.equal(parseCountsSide("left"), "left");
  assert.equal(parseCountsSide("middle"), "left");
  assert.equal(parseCountsSide(undefined), "left");
});
