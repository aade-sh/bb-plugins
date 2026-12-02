// Page snapshots for the UI audit: a copy of the page whose words cannot be
// read. Every letter becomes a random letter of the same case and every digit
// a random digit; spaces, punctuation, and lengths stay, so the layout holds.
// Scrambling runs in the page, before anything leaves it.

type Random = () => number;

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
const DIGITS = "0123456789";

function pick(alphabet: string, random: Random): string {
  return alphabet[Math.floor(random() * alphabet.length)] ?? alphabet[0];
}

function scrambleChar(char: string, random: Random): string {
  if (/\p{Ll}/u.test(char)) return pick(LOWER, random);
  if (/\p{Lu}/u.test(char)) return pick(UPPER, random);
  if (/\p{L}/u.test(char)) return pick(LOWER, random);
  if (/\p{N}/u.test(char)) return pick(DIGITS, random);
  return char;
}

/** "Fix PR #42." becomes e.g. "Qmz WT #87." */
export function scrambleText(text: string, random: Random = Math.random): string {
  let out = "";
  for (const char of text) out += scrambleChar(char, random);
  return out;
}

/** Attributes that carry words a person wrote or read; their values are scrambled. */
export const CONTENT_ATTRIBUTES = [
  "title",
  "aria-label",
  "aria-description",
  "aria-valuetext",
  "alt",
  "placeholder",
  "value",
  "href",
  "label",
  "content",
  "data-tooltip",
] as const;

/** Elements whose content cannot or must not travel: dropped from the copy. */
export const DROPPED_SELECTOR = "script, noscript, iframe, object, embed, video, audio, canvas, link, meta, template";

/** A 1×1 transparent image in place of every picture. */
export const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
