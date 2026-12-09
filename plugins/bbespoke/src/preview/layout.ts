// Markdown file-preview layout: a maximum
// width in characters, optional centering, and space above the text, kept
// apart from the colour scheme. Pure, so `node --test` can run it.

export const PREVIEW_DEFAULTS = { width: 80, centered: true, topSpace: 24 } as const;

export const WIDTH_RANGE = { min: 20, max: 200 } as const;
export const TOP_SPACE_RANGE = { min: 0, max: 256 } as const;

/** A whole number inside the range, or the fallback for anything else. */
function wholeNumberIn(value: unknown, range: { min: number; max: number }, fallback: number): number {
  if (typeof value !== "number" || !Number.isInteger(value)) return fallback;
  return value >= range.min && value <= range.max ? value : fallback;
}

export interface PreviewLayout {
  width: number;
  centered: boolean;
  topSpace: number;
}

/** Stored setting values are untrusted: anything invalid (or not loaded yet) takes its default. */
export function previewLayout(values: Readonly<Record<string, unknown>> = {}): PreviewLayout {
  return {
    width: wholeNumberIn(values.previewWidth, WIDTH_RANGE, PREVIEW_DEFAULTS.width),
    centered: typeof values.previewCentered === "boolean" ? values.previewCentered : PREVIEW_DEFAULTS.centered,
    topSpace: wholeNumberIn(values.previewTopSpace, TOP_SPACE_RANGE, PREVIEW_DEFAULTS.topSpace),
  };
}

/** The style rule for Markdown file previews; chat, diffs, and editors are out of scope. */
export function previewCss(values?: Readonly<Record<string, unknown>>): string {
  const { width, centered, topSpace } = previewLayout(values);
  return `:root [data-file-preview-scroll-container] [data-markdown-preview] {
  max-width: ${width}ch;
  margin-inline: ${centered ? "auto" : "0"};
  padding-block-start: ${topSpace}px;
}`;
}
