import assert from "node:assert/strict";
import test from "node:test";
import { placeTip } from "./tip-place.ts";

const rect = (left: number, top: number, width = 12, height = 12) =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

test("placeTip centres the tooltip 4px above its target", () => {
  assert.deepEqual(placeTip(rect(200, 300), { width: 100, height: 28 }, 1200), { left: 156, top: 268 });
});

test("placeTip keeps the tooltip 8px inside the window", () => {
  assert.equal(placeTip(rect(20, 300), { width: 200, height: 28 }, 1200).left, 8);
  assert.equal(placeTip(rect(1180, 300), { width: 200, height: 28 }, 1200).left, 992);
});

test("placeTip goes below the target when there is no room above", () => {
  assert.equal(placeTip(rect(200, 20), { width: 100, height: 28 }, 1200).top, 36);
});
