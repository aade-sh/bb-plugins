import assert from "node:assert/strict";
import test from "node:test";
import { bounceOf, glideFrames, glidesResize } from "./composer-motion.ts";

test("a new line or a cleared box glides", () => {
  assert.equal(glidesResize({ delta: 20, bbResizing: false }), true);
  assert.equal(glidesResize({ delta: -120, bbResizing: false }), true);
});

test("a change during bb's own open or close stays bb's", () => {
  assert.equal(glidesResize({ delta: 62, bbResizing: true }), false);
});

test("a change under half a pixel does not glide", () => {
  assert.equal(glidesResize({ delta: 0.4, bbResizing: false }), false);
});

test("the bounce is 1px past the new height, in the direction of the change", () => {
  assert.equal(bounceOf(20), 1);
  assert.equal(bounceOf(-120), -1);
});

test("a small change bounces at most a quarter of itself", () => {
  assert.equal(bounceOf(2), 0.5);
  assert.equal(bounceOf(0), 0);
});

test("the glide passes the new height and settles on it, with room for the bounce", () => {
  const grow = glideFrames(68, 268, "settle", "in-out");
  assert.deepEqual(grow.map((frame) => frame.height), ["68px", "269px", "268px"]);
  assert.deepEqual([grow[1].offset, grow[0].minHeight, grow[0].maxHeight], [0.6, "68px", "269px"]);
  const smaller = glideFrames(268, 68);
  assert.deepEqual(smaller.map((frame) => frame.height), ["268px", "67px", "68px"]);
  assert.deepEqual([smaller[2].minHeight, smaller[2].maxHeight], ["67px", "268px"]);
});
