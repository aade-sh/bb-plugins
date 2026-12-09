// node --experimental-strip-types --test layout.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { previewCss, previewLayout } from "./layout.ts";

test("defaults: 80 characters, centered, 24px top space", () => {
  assert.deepEqual(previewLayout({}), { width: 80, centered: true, topSpace: 24 });
});

test("valid values pass through", () => {
  assert.deepEqual(previewLayout({ previewWidth: 100, previewCentered: false, previewTopSpace: 0 }), {
    width: 100,
    centered: false,
    topSpace: 0,
  });
});

test("out-of-range, fractional, and wrong-type values fall back", () => {
  assert.deepEqual(previewLayout({ previewWidth: 19, previewCentered: "yes", previewTopSpace: 257 }), {
    width: 80,
    centered: true,
    topSpace: 24,
  });
  assert.equal(previewLayout({ previewWidth: 80.5 }).width, 80);
});

test("css carries the values", () => {
  const css = previewCss({ previewWidth: 120, previewCentered: false, previewTopSpace: 8 });
  assert.match(css, /max-width: 120ch;/);
  assert.match(css, /margin-inline: 0;/);
  assert.match(css, /padding-block-start: 8px;/);
});

test("settings that have not loaded read as the defaults", () => {
  assert.deepEqual(previewLayout(undefined), previewLayout({}));
  assert.equal(previewCss(undefined), previewCss({}));
});
