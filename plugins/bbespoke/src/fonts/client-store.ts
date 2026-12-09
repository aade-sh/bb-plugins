import {
  DEFAULT_CONFIG,
  normalizeConfig,
  normalizeStoredCatalog,
  type FontCatalog,
  type FontsConfig,
} from "./domain.ts";

export const CONFIG_STORAGE_KEY = "bbespoke-fonts:config";
export const CATALOG_STORAGE_KEY = "bbespoke-fonts:catalog";
export const CHANNEL_NAME = "bbespoke-fonts:changes";
/** Where releases before 0.5.0 kept the fonts config; read once, then removed. */
export const PREVIOUS_CONFIG_STORAGE_KEY = "bb-plugin-fonts:config:v2";
const PREVIOUS_CATALOG_STORAGE_KEY = "bb-plugin-fonts:catalog:v1";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function readJson(storage: StorageLike, key: string): unknown {
  try {
    const stored = storage.getItem(key);
    return stored === null ? null : JSON.parse(stored);
  } catch {
    return null;
  }
}

export function loadConfig(storage: StorageLike = localStorage): FontsConfig {
  const current = readJson(storage, CONFIG_STORAGE_KEY);
  if (current !== null) return normalizeConfig(current);
  const previous = readJson(storage, PREVIOUS_CONFIG_STORAGE_KEY);
  if (previous === null) return normalizeConfig(DEFAULT_CONFIG);
  const moved = normalizeConfig(previous);
  try {
    storage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(moved));
    storage.removeItem?.(PREVIOUS_CONFIG_STORAGE_KEY);
    storage.removeItem?.(PREVIOUS_CATALOG_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
  return moved;
}

export function saveConfig(config: FontsConfig, storage: StorageLike = localStorage) {
  const normalized = normalizeConfig(config);
  storage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function loadCatalog(storage: StorageLike = localStorage): FontCatalog | null {
  return normalizeStoredCatalog(readJson(storage, CATALOG_STORAGE_KEY));
}

export function saveCatalog(catalog: FontCatalog, storage: StorageLike = localStorage) {
  const normalized = normalizeStoredCatalog(catalog);
  if (!normalized) throw new Error("Invalid font catalog");
  storage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function clearCatalog(storage: StorageLike = localStorage) {
  try {
    storage.removeItem?.(CATALOG_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}
