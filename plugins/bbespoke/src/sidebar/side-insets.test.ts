// node --experimental-strip-types --test side-insets.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { insetVariables, sideInsets } from "./side-insets.ts";

test("overlay scroll bars: 8px on each side, all of it padding", () => {
  assert.deepEqual(sideInsets(0), { inset: 8, paddingRight: 8 });
});

test("classic 11px scroll bar: the strip is the right side, the left pads to match", () => {
  assert.deepEqual(sideInsets(11), { inset: 11, paddingRight: 0 });
});

test("a narrow strip tops up to 8px on the right", () => {
  assert.deepEqual(sideInsets(4.4), { inset: 8, paddingRight: 4 });
});

test("bad measurements fall back to no strip", () => {
  assert.deepEqual(sideInsets(Number.NaN), { inset: 8, paddingRight: 8 });
  assert.deepEqual(sideInsets(-3), { inset: 8, paddingRight: 8 });
});

test("variables carry px units", () => {
  assert.deepEqual(insetVariables(sideInsets(11)), { "--bbespoke-inset": "11px", "--bbespoke-inset-right": "0px" });
});
