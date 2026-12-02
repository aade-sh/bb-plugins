// node --experimental-strip-types --test settings.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { rootAttributes } from "./settings.ts";

test("defaults: drive loader, surface chips, nothing turned off", () => {
  assert.deepEqual(rootAttributes({}), { loader: "drive", chips: "surface", corners: "soft", off: [] });
});

test("turned-off toggles become CSS tokens; unknown values fall back", () => {
  assert.deepEqual(
    rootAttributes({ loader: "orbit", toolChips: "plain", corners: "square", shimmer: false, streamingCaret: false, promptBar: true }),
    { loader: "orbit", chips: "plain", corners: "square", off: ["shimmer", "caret"] },
  );
  assert.deepEqual(rootAttributes({ loader: "surfer", toolChips: 3, corners: "round", workRows: "no" }), {
    loader: "drive",
    chips: "surface",
    corners: "soft",
    off: [],
  });
});
