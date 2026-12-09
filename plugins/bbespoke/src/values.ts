// Small pure helpers for values read from settings or browser storage, which
// are untrusted. Every part uses these instead of its own copy.

/** The value when it is one of the options, else the fallback. */
export function oneOf<T extends string>(options: readonly T[], value: unknown, fallback: T): T {
  return options.find((option) => option === value) ?? fallback;
}

/** The number, kept between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
