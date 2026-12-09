import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "./domain.ts";
import { CONFIG_STORAGE_KEY, PREVIOUS_CONFIG_STORAGE_KEY, loadCatalog, loadConfig, saveCatalog, saveConfig } from "./client-store.ts";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

describe("client font storage", () => {
  it("recovers safely from invalid JSON", () => {
    const storage = memoryStorage();
    storage.setItem(PREVIOUS_CONFIG_STORAGE_KEY, "{");
    expect(loadConfig(storage)).toEqual(DEFAULT_CONFIG);
  });

  it("loads settings from the previous key when the current key is empty", () => {
    const storage = memoryStorage();
    storage.setItem(PREVIOUS_CONFIG_STORAGE_KEY, JSON.stringify({
      version: 1,
      roles: { code: { family: "Berkeley Mono" } },
    }));
    const config = loadConfig(storage);
    expect(config.version).toBe(2);
    expect(config.roles.code).toMatchObject({ family: "Berkeley Mono", familyKind: "named" });
    saveConfig(config, storage);
    expect(storage.getItem(CONFIG_STORAGE_KEY)).not.toBeNull();
  });

  it("moves settings from the previous key to the current one", () => {
    const storage = memoryStorage();
    storage.setItem(PREVIOUS_CONFIG_STORAGE_KEY, JSON.stringify({
      version: 1,
      roles: { code: { family: "Berkeley Mono" } },
    }));
    const migrated = loadConfig(storage);
    expect(JSON.parse(storage.getItem(CONFIG_STORAGE_KEY)!)).toEqual(migrated);
    expect(storage.getItem(PREVIOUS_CONFIG_STORAGE_KEY)).toBeNull();
    expect(loadConfig(storage)).toEqual(migrated);
  });

  it("round-trips normalized configuration and catalogs", () => {
    const storage = memoryStorage();
    const config = saveConfig({
      ...DEFAULT_CONFIG,
      revision: 3,
      roles: { ...DEFAULT_CONFIG.roles, code: { ...DEFAULT_CONFIG.roles.code, family: "  Mono  " } },
    }, storage);
    expect(loadConfig(storage)).toEqual(config);

    const catalog = saveCatalog({
      version: 1,
      scannedAt: 8,
      families: [{ family: "Inter", styles: ["Regular"] }],
    }, storage);
    expect(loadCatalog(storage)).toEqual(catalog);
  });
});
