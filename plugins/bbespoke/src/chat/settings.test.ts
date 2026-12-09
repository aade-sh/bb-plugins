// node --experimental-strip-types --test settings.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { TOGGLES, rootAttributes } from "./settings.ts";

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

test("every off token has CSS, and the CSS uses no other token", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = (await Promise.all(["app.css", "lucide-icons.css"].map((name) => readFile(new URL(name, import.meta.url), "utf8")))).join("\n");
  const used = new Set([...css.matchAll(/data-bbespoke-chat-off~="([a-z-]+)"/g)].map((match) => match[1]));
  assert.deepEqual([...used].sort(), Object.values(TOGGLES).sort());
});

test("settings that have not loaded read as the defaults", () => {
  assert.deepEqual(rootAttributes(undefined), rootAttributes({}));
});
