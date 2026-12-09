// Hint styling. Three layers, later wins:
//   1. structural CSS that reads --bbespoke-keys-* variables (with fallbacks)
//   2. a theme preset that sets those variables
//   3. the user's Custom CSS setting, appended verbatim
// skills/bbespoke-keys/SKILL.md documents the variables and selectors for agents.

import { THEMES, type Theme } from "./config.ts";

export const ROOT_ATTR = "data-bbespoke-keys-root";
const ROOT = `[${ROOT_ATTR}]`;

// How a hint label looks, wherever it sits. The overlay places it; the
// settings page's sample (hintSampleCss) shows it inline.
const HINT_LOOK = `
  padding: var(--bbespoke-keys-padding, 1px 4px);
  border-radius: var(--bbespoke-keys-radius, 3px);
  font-family: var(--bbespoke-keys-font, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: var(--bbespoke-keys-font-size, 11px);
  font-weight: var(--bbespoke-keys-font-weight, 600);
  line-height: 1.3;
  letter-spacing: var(--bbespoke-keys-letter-spacing, .04em);
  text-transform: var(--bbespoke-keys-text-transform, uppercase);
  color: var(--bbespoke-keys-fg);
  background: var(--bbespoke-keys-bg);
  border: 1px solid var(--bbespoke-keys-border);
  border-bottom-width: var(--bbespoke-keys-border-bottom, 1px);
  box-shadow: var(--bbespoke-keys-shadow, 0 1px 3px rgba(0,0,0,.35));
  opacity: var(--bbespoke-keys-opacity, 1);
  white-space: nowrap;
`;

// Letters already typed fade (or take the accent), in the overlay and the sample.
const TYPED_LOOK = "opacity: var(--bbespoke-keys-typed-opacity, .35); color: var(--bbespoke-keys-typed-color, inherit);";

const BASE = `
${ROOT} { position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; }
${ROOT} .bbespoke-keys-hint {
  position: absolute;
  transform: translate(var(--bbespoke-keys-offset-x, 0px), var(--bbespoke-keys-offset-y, 0px));${HINT_LOOK}}
${ROOT} .bbespoke-keys-hint.edge {
  transform: translate(calc(-50% + var(--bbespoke-keys-offset-x, 0px)), calc(-80% + var(--bbespoke-keys-offset-y, 0px)));
}
${ROOT} .bbespoke-keys-hint .typed { ${TYPED_LOOK} }
`;

const THEME_VARS: Record<Theme, string> = {
  vimium: "--bbespoke-keys-bg: #fde77a; --bbespoke-keys-fg: #1a1400; --bbespoke-keys-border: #c9a227;",
  // bb's own key chip look: card surface, bb border, a keycap bottom edge.
  keycap:
    "--bbespoke-keys-bg: var(--card, #fff); --bbespoke-keys-fg: var(--foreground, #151419); --bbespoke-keys-border: color-mix(in oklab, var(--foreground, #151419) 22%, transparent); --bbespoke-keys-border-bottom: 2px; --bbespoke-keys-shadow: 0 2px 6px rgba(0,0,0,.14); --bbespoke-keys-font: var(--font-mono, ui-monospace, monospace); --bbespoke-keys-font-weight: 600; --bbespoke-keys-radius: 5px; --bbespoke-keys-padding: 0 5px; --bbespoke-keys-typed-color: var(--primary, #cc4710); --bbespoke-keys-typed-opacity: 1;",
  // bb's own tokens, so the preset follows the app theme and light/dark mode.
  bb: "--bbespoke-keys-bg: var(--primary, #cc4710); --bbespoke-keys-fg: var(--primary-foreground, #fff); --bbespoke-keys-border: transparent; --bbespoke-keys-font: var(--font-mono, ui-monospace, monospace); --bbespoke-keys-radius: var(--radius, 4px);",
  mono: "--bbespoke-keys-bg: var(--foreground, #151419); --bbespoke-keys-fg: var(--background, #fbfaf8); --bbespoke-keys-border: transparent; --bbespoke-keys-shadow: none; --bbespoke-keys-font: var(--font-mono, ui-monospace, monospace);",
};

// Insert mode: while the composer has focus, keys type text and `f` is a
// letter. A ring and an INSERT badge on the composer make that visible.
const COMPOSER = "[data-promptbox]";

const INSERT = `
${COMPOSER}:focus-within {
  box-shadow: 0 0 0 var(--bbespoke-keys-insert-width, 2px) var(--bbespoke-keys-insert-color) !important;
}
${COMPOSER}:focus-within::after {
  content: var(--bbespoke-keys-insert-label, "INSERT \\00B7  ESC");
  display: var(--bbespoke-keys-insert-badge, block);
  position: absolute;
  top: 0;
  right: 14px;
  transform: translateY(-50%);
  padding: 0 6px;
  border-radius: 4px;
  font: 600 10px/16px var(--bbespoke-keys-font, ui-monospace, SFMono-Regular, Menlo, monospace);
  letter-spacing: .06em;
  color: var(--bbespoke-keys-insert-fg);
  background: var(--bbespoke-keys-insert-color);
  pointer-events: none;
  z-index: 1;
}
`;

const INSERT_VARS: Record<Theme, string> = {
  vimium: "--bbespoke-keys-insert-color: #e0b400; --bbespoke-keys-insert-fg: #1a1400;",
  keycap: "--bbespoke-keys-insert-color: var(--ring, #f36525); --bbespoke-keys-insert-fg: var(--primary-foreground, #fff);",
  bb: "--bbespoke-keys-insert-color: var(--primary, #cc4710); --bbespoke-keys-insert-fg: var(--primary-foreground, #fff);",
  mono: "--bbespoke-keys-insert-color: var(--foreground, #151419); --bbespoke-keys-insert-fg: var(--background, #fbfaf8);",
};

/** `enabled` = vim keys on; without them there is no mode to show. */
export function buildCss(theme: Theme, customCss: string, enabled = true): string {
  const insert = enabled ? `${INSERT}\n${COMPOSER} { ${INSERT_VARS[theme]} }\n` : "";
  return `${BASE}\n${ROOT} { ${THEME_VARS[theme]} }\n${insert}/* Custom CSS */\n${customCss}\n`;
}

const SAMPLE = "[data-bbespoke-hint-sample]";

/**
 * Hint labels in each theme for the settings page's sample: a
 * .bbespoke-keys-hint inside [data-bbespoke-hint-sample="<theme>"], sitting inline.
 */
export function hintSampleCss(): string {
  const themes = THEMES.map((theme) => `[data-bbespoke-hint-sample="${theme}"] { ${THEME_VARS[theme]} }`).join("\n");
  return `${themes}\n${SAMPLE} .bbespoke-keys-hint { display: inline-block;${HINT_LOOK}}\n${SAMPLE} .bbespoke-keys-hint .typed { ${TYPED_LOOK} }\n`;
}
