import { clamp } from "../values.ts";

export const ROLE_IDS = ["interface", "code", "serif"] as const;
export type RoleId = (typeof ROLE_IDS)[number];
export type FontStyle = "normal" | "italic" | "oblique";
export const GENERIC_FAMILIES = [
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
] as const;
export type GenericFamily = (typeof GENERIC_FAMILIES)[number];
export type FontFamilyKind = "named" | "generic";

export interface RoleConfig {
  family: string | null;
  familyKind: FontFamilyKind;
  size: number | null;
  weight: number | null;
  style: FontStyle | null;
  lineHeight: number | null;
  letterSpacing: number | null;
}

export interface FontsConfig {
  version: 2;
  revision: number;
  writer: string;
  roles: Record<RoleId, RoleConfig>;
}

export interface FontFamily {
  family: string;
  styles: string[];
}

export interface FontCatalog {
  version: 1;
  scannedAt: number;
  families: FontFamily[];
}

export interface LocalFontRecord {
  family: string;
  style: string;
}

export interface TypographyPlan {
  rootProperties: Record<string, string>;
  rules: string;
}

const EMPTY_ROLE: RoleConfig = {
  family: null,
  familyKind: "named",
  size: null,
  weight: null,
  style: null,
  lineHeight: null,
  letterSpacing: null,
};

export const DEFAULT_CONFIG: FontsConfig = {
  version: 2,
  revision: 0,
  writer: "",
  roles: {
    interface: { ...EMPTY_ROLE },
    code: { ...EMPTY_ROLE },
    serif: { ...EMPTY_ROLE },
  },
};

/** Each number a role can set: minimum, maximum, and step. */
export const NUMBER_BOUNDS = {
  size: [10, 24, 0.5],
  weight: [100, 900, 100],
  lineHeight: [1, 2, 0.01],
  letterSpacing: [-0.1, 0.2, 0.005],
} as const;

export function snapToStep(value: number, step: number) {
  return Number((Math.round(value / step) * step).toFixed(3));
}

function normalizeNumber(
  value: unknown,
  key: keyof typeof NUMBER_BOUNDS,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const [minimum, maximum, step] = NUMBER_BOUNDS[key];
  if (value < minimum || value > maximum) return null;
  return snapToStep(value, step);
}

const FONT_STYLES: readonly FontStyle[] = ["normal", "italic", "oblique"];

/** A single family name, never CSS: trimmed, at most 200 characters, or null. */
function normalizeFamily(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 200) : null;
}

/** "generic" only for a known generic keyword; anything else is a named family. */
function normalizeFamilyKind(kind: unknown, family: string | null): FontFamilyKind {
  return kind === "generic" && family && GENERIC_FAMILIES.includes(family as GenericFamily) ? "generic" : "named";
}

function normalizeStyle(value: unknown): FontStyle | null {
  return FONT_STYLES.includes(value as FontStyle) ? (value as FontStyle) : null;
}

function normalizeRole(value: unknown): RoleConfig {
  const input = value && typeof value === "object"
    ? (value as Partial<RoleConfig>)
    : {};
  const family = normalizeFamily(input.family);
  return {
    family,
    familyKind: normalizeFamilyKind(input.familyKind, family),
    size: normalizeNumber(input.size, "size"),
    weight: normalizeNumber(input.weight, "weight"),
    style: normalizeStyle(input.style),
    lineHeight: normalizeNumber(input.lineHeight, "lineHeight"),
    letterSpacing: normalizeNumber(input.letterSpacing, "letterSpacing"),
  };
}

export function normalizeConfig(value: unknown): FontsConfig {
  const input = value && typeof value === "object"
    ? (value as Partial<FontsConfig>)
    : {};
  const roles = input.roles && typeof input.roles === "object"
    ? input.roles as Partial<Record<RoleId, RoleConfig>>
    : {};
  return {
    version: 2,
    revision: typeof input.revision === "number" && Number.isFinite(input.revision)
      ? Math.max(0, Math.floor(input.revision))
      : 0,
    writer: typeof input.writer === "string" ? input.writer.slice(0, 100) : "",
    roles: {
      interface: normalizeRole(roles.interface),
      code: normalizeRole(roles.code),
      serif: normalizeRole(roles.serif),
    },
  };
}

export function normalizeCatalog(
  records: LocalFontRecord[],
  scannedAt = Date.now(),
): FontCatalog {
  const families = new Map<string, FontFamily>();
  for (const record of records) {
    const family = record.family.trim();
    if (!family || family.startsWith(".")) continue;
    const key = family.toLocaleLowerCase();
    const existing = families.get(key) ?? { family, styles: [] };
    const style = record.style.trim();
    if (style && !existing.styles.some((item) => item.toLocaleLowerCase() === style.toLocaleLowerCase())) {
      existing.styles.push(style);
    }
    families.set(key, existing);
  }
  return {
    version: 1,
    scannedAt,
    families: [...families.values()]
      .map((item) => ({ ...item, styles: item.styles.sort((a, b) => a.localeCompare(b)) }))
      .sort((a, b) => a.family.localeCompare(b.family)),
  };
}

export function normalizeStoredCatalog(value: unknown): FontCatalog | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<FontCatalog>;
  if (input.version !== 1 || typeof input.scannedAt !== "number" || !Array.isArray(input.families)) return null;
  const records = input.families.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const family = (entry as Partial<FontFamily>).family;
    const styles = (entry as Partial<FontFamily>).styles;
    if (typeof family !== "string") return [];
    return (Array.isArray(styles) ? styles : [""])
      .filter((style): style is string => typeof style === "string")
      .map((style) => ({ family, style }));
  });
  return normalizeCatalog(records, input.scannedAt);
}

function matchRank(family: string, query: string): number {
  const candidate = family.toLocaleLowerCase();
  if (candidate === query) return 0;
  if (candidate.startsWith(query)) return 1;
  if (candidate.split(/\s+/).some((word) => word.startsWith(query))) return 2;
  return candidate.includes(query) ? 3 : -1;
}

export function searchFamilies(
  families: FontFamily[],
  query: string,
  limit = 50,
): FontFamily[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return families
    .map((family) => ({ family, rank: normalizedQuery ? matchRank(family.family, normalizedQuery) : 1 }))
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.family.family.localeCompare(b.family.family))
    .slice(0, limit)
    .map(({ family }) => family);
}

/** The theme token that carries each role's family. */
export const ROOT_FONT_TOKENS: Record<RoleId, string> = {
  interface: "--font-sans",
  code: "--font-mono",
  serif: "--font-serif",
};

const TEXT_SCALE = {
  "--text-xs": 12 / 14,
  "--text-sm": 1,
  "--text-base": 16 / 14,
  "--text-lg": 18 / 14,
  "--text-xl": 20 / 14,
} as const;

export const ROOT_TOKENS = [
  ...Object.values(ROOT_FONT_TOKENS),
  ...Object.keys(TEXT_SCALE),
  ...Object.keys(TEXT_SCALE).map((token) => `${token}--line-height`),
  "--font-weight-light",
  "--font-weight-normal",
  "--font-weight-medium",
  "--font-weight-semibold",
  "--leading-tight",
  "--leading-snug",
  "--leading-normal",
  "--leading-relaxed",
  "--tracking-tight",
  "--tracking-normal",
  "--tracking-wide",
  "--tracking-wider",
  "--tracking-widest",
] as const;

function format(value: number, digits = 3) {
  return Number(value.toFixed(digits)).toString();
}

type ThemeProperties = Record<string, string>;

/** A theme token as a number; a missing, unreadable, or zero value takes the fallback. */
function themeNumber(theme: ThemeProperties, token: string, fallback: number) {
  return Number.parseFloat(theme[token] ?? "") || fallback;
}

function mapTokens<T>(tokens: Record<string, T>, value: (token: string, entry: T) => string) {
  return Object.fromEntries(Object.entries(tokens).map(([token, entry]) => [token, value(token, entry)]));
}

const FALLBACK_FAMILIES: Record<RoleId, string> = {
  interface: "sans-serif",
  code: "monospace",
  serif: "serif",
};

/** A chosen family as a CSS font-family, with the role's generic fallback. Generic keywords stay unquoted. */
export function familyCss(role: RoleId, family: string, familyKind: FontFamilyKind) {
  const primary = familyKind === "generic" ? family : JSON.stringify(family);
  return `${primary}, ${FALLBACK_FAMILIES[role]}`;
}

/** Each role's chosen family on its root token. */
function familyProperties(config: FontsConfig) {
  const properties: Record<string, string> = {};
  for (const role of ROLE_IDS) {
    const { family, familyKind } = config.roles[role];
    if (family) properties[ROOT_FONT_TOKENS[role]] = familyCss(role, family, familyKind);
  }
  return properties;
}

/** Every text size scales with the Interface size, so bb's hierarchy holds. */
function sizeProperties(size: number, theme: ThemeProperties) {
  const scale = size / themeNumber(theme, "--text-sm", 14);
  return mapTokens(TEXT_SCALE, (token, ratio) => {
    const themeValue = Number.parseFloat(theme[token] ?? "");
    return `${format(Number.isFinite(themeValue) ? themeValue * scale : size * ratio)}px`;
  });
}

const WEIGHT_FALLBACKS = {
  "--font-weight-light": 300,
  "--font-weight-normal": 400,
  "--font-weight-medium": 500,
  "--font-weight-semibold": 600,
};

/** Every weight moves by the same step as the normal weight. */
function weightProperties(weight: number, theme: ThemeProperties) {
  const offset = weight - themeNumber(theme, "--font-weight-normal", 400);
  return mapTokens(WEIGHT_FALLBACKS, (token, fallback) => String(clamp(themeNumber(theme, token, fallback) + offset, 100, 900)));
}

const LINE_HEIGHT_TOKENS = Object.fromEntries(
  [...Object.keys(TEXT_SCALE).map((item) => `${item}--line-height`), "--leading-tight", "--leading-snug", "--leading-normal", "--leading-relaxed"]
    .map((token) => [token, null]),
);

/** Every line height scales by the ratio of the chosen one to the theme's interface line height. */
function lineHeightProperties(lineHeight: number, theme: ThemeProperties) {
  const themeNormal = themeNumber(theme, "--bb-interface-line-height", themeNumber(theme, "--leading-normal", 1.5));
  const scale = lineHeight / themeNormal;
  return mapTokens(LINE_HEIGHT_TOKENS, (token) => {
    const themeValue = theme[token];
    return themeValue ? `calc((${themeValue}) * ${format(scale, 5)})` : format(lineHeight);
  });
}

const TRACKING_FALLBACKS = {
  "--tracking-tight": -0.025,
  "--tracking-normal": 0,
  "--tracking-wide": 0.025,
  "--tracking-wider": 0.05,
  "--tracking-widest": 0.1,
};

/** Every tracking step moves by the same amount as the normal one. */
function letterSpacingProperties(letterSpacing: number, theme: ThemeProperties) {
  const offset = letterSpacing - themeNumber(theme, "--tracking-normal", 0);
  return mapTokens(TRACKING_FALLBACKS, (token, fallback) => {
    const themeValue = theme[token];
    return themeValue ? `calc((${themeValue}) + ${format(offset)}em)` : `${format(fallback + letterSpacing)}em`;
  });
}

/** The Interface role's numbers set bb's root tokens, in this order. */
const INTERFACE_TOKENS = [
  ["size", sizeProperties],
  ["weight", weightProperties],
  ["lineHeight", lineHeightProperties],
  ["letterSpacing", letterSpacingProperties],
] as const;

/** The Code and Serif roles' numbers and style, as declarations, in this order. */
const ROLE_DECLARATIONS = [
  ["size", (value) => `font-size:${format(value as number)}px`],
  ["weight", (value) => `font-weight:${value}`],
  ["style", (value) => `font-style:${value}`],
  ["lineHeight", (value) => `line-height:${format(value as number)}`],
  ["letterSpacing", (value) => `letter-spacing:${format(value as number)}em`],
] as const satisfies readonly (readonly [keyof RoleConfig, (value: number | string) => string])[];

function declarations(config: RoleConfig) {
  return ROLE_DECLARATIONS
    .flatMap(([key, declaration]) => {
      const value = config[key];
      return value === null ? [] : [`${declaration(value)}!important`];
    })
    .join(";");
}

/** Rules for what root tokens cannot reach: the Interface style, and the Code and Serif roles. */
function roleRules(config: FontsConfig) {
  const { interface: ui, code, serif } = config.roles;
  const rules: (readonly [string, string])[] = [
    ["body,button,input,textarea,select", ui.style === null ? "" : `font-style:${ui.style}!important`],
    ['code,pre,kbd,samp,.font-mono,[class*="font-mono"]', declarations(code)],
    ['.font-serif,[class*="font-serif"]', declarations(serif)],
  ];
  return rules
    .filter(([, body]) => body)
    .map(([selector, body]) => `${selector}{${body}}`)
    .join("\n");
}

export function buildTypographyPlan(
  configValue: unknown,
  themeProperties: ThemeProperties = {},
): TypographyPlan {
  const config = normalizeConfig(configValue);
  const ui = config.roles.interface;
  const rootProperties = familyProperties(config);
  for (const [key, properties] of INTERFACE_TOKENS) {
    const value = ui[key];
    if (value !== null) Object.assign(rootProperties, properties(value, themeProperties));
  }
  return { rootProperties, rules: roleRules(config) };
}

export function configsEqual(left: FontsConfig, right: FontsConfig) {
  return JSON.stringify({ ...left, revision: 0, writer: "" }) === JSON.stringify({ ...right, revision: 0, writer: "" });
}

export function compareConfigVersions(left: FontsConfig, right: FontsConfig) {
  return left.revision - right.revision || left.writer.localeCompare(right.writer);
}
