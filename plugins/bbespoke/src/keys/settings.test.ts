import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CHARS, DEFAULT_SCROLL_STEP, parseSettings } from "./config.ts";
import { buildCss } from "./style.ts";
import { keysSettings } from "./settings-def.ts";

test("parseSettings: defaults for missing values", () => {
  assert.deepEqual(parseSettings(undefined), {
    enabled: true,
    chars: DEFAULT_CHARS,
    scrollStep: DEFAULT_SCROLL_STEP,
    theme: "keycap",
    customCss: "",
    disabledKeys: "",
  });
});

test("parseSettings: disabledKeys keeps unique normal-mode keys only", () => {
  assert.equal(parseSettings({ disabledKeys: "jk" }).disabledKeys, "jk");
  assert.equal(parseSettings({ disabledKeys: "j, k, x, j, G" }).disabledKeys, "jkG");
  assert.equal(parseSettings({ disabledKeys: 5 }).disabledKeys, "");
});

test("parseSettings: keeps valid values", () => {
  const s = parseSettings({ vimKeys: false, hintCharacters: "ASDF", scrollStep: 120, theme: "bb", customCss: "x{}" });
  assert.deepEqual(s, { enabled: false, chars: "asdf", scrollStep: 120, theme: "bb", customCss: "x{}", disabledKeys: "" });
});

test("parseSettings: rejects bad values", () => {
  const s = parseSettings({ scrollStep: -5, theme: "neon", customCss: 42 });
  assert.equal(s.scrollStep, DEFAULT_SCROLL_STEP);
  assert.equal(s.theme, "keycap");
  assert.equal(s.customCss, "");
  assert.equal(parseSettings({ scrollStep: "999999" }).scrollStep, 2000);
});

test("buildCss: custom CSS comes after the theme so it wins", () => {
  const css = buildCss("bb", "[data-bbespoke-keys-root] { --bbespoke-keys-bg: red; }");
  assert.ok(css.indexOf("var(--primary") < css.indexOf("--bbespoke-keys-bg: red"));
  assert.match(css, /\.bbespoke-keys-hint \.typed/);
});

test("buildCss: composer insert ring only while vim keys are on", () => {
  assert.match(buildCss("vimium", "", true), /\[data-promptbox\]:focus-within/);
  assert.doesNotMatch(buildCss("vimium", "", false), /data-promptbox/);
});

test("the declared setting defaults parse to the same config as no settings", () => {
  const declared = Object.fromEntries(Object.entries(keysSettings).map(([key, setting]) => [key, setting.default]));
  assert.deepEqual(parseSettings(declared), parseSettings(undefined));
});

test("a tiny scroll step still scrolls one pixel", () => {
  assert.equal(parseSettings({ scrollStep: 0.3 }).scrollStep, 1);
});
