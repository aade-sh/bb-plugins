import assert from "node:assert/strict";
import test from "node:test";
import { flipped } from "./motion-flags.ts";

test("a test switch turns its motion off, then on again", () => {
  assert.deepEqual(flipped([], "glide"), ["glide"]);
  assert.deepEqual(flipped(["glide"], "glide"), []);
});

test("a switch leaves the other motions as they are", () => {
  assert.deepEqual(flipped(["bubble"], "glide"), ["bubble", "glide"]);
});
