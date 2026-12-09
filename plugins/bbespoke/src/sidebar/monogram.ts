// Two-letter project mark for a row's top line ("CA" for "campfire", "BP" for "bb-plugins").

const WORD_SPLIT = /[\s\-_./]+/;

/** First letters of the first two words, or the first two letters of one word. */
export function monogram(name: string | null): string {
  const words = (name ?? "").split(WORD_SPLIT).filter((word) => word.length > 0);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase() || "?";
}
