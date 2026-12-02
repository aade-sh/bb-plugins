// node --experimental-strip-types --test settings.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { rootAttributes } from "./settings.ts";

test("defaults: drive loader, plain rows, square corners, nothing turned off", () => {
  assert.deepEqual(rootAttributes({}), { loader: "drive", chips: "plain", corners: "square", off: [] });
});

test("turned-off toggles become CSS tokens; unknown values fall back", () => {
  assert.deepEqual(
    rootAttributes({ loader: "orbit", toolChips: "surface", corners: "soft", shimmer: false, streamingCaret: false, promptBar: true }),
    { loader: "orbit", chips: "surface", corners: "soft", off: ["shimmer", "caret"] },
  );
  assert.deepEqual(rootAttributes({ loader: "surfer", toolChips: 3, corners: "round", workRows: "no" }), {
    loader: "drive",
    chips: "plain",
    corners: "square",
    off: [],
  });
});
