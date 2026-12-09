// The Fonts editor; the settings page shows it in its
// Fonts tab. Choices stay in this browser (client-store.ts). While the editor
// is open, the content script (client-runtime.ts) previews the draft; Save
// keeps it, and closing the editor goes back to what was saved.
import { useEffect, useState } from "react";
import {
  commitConfig,
  previewConfig,
  readThemeDefaults,
  revertPreview,
  subscribeExternalSave,
  subscribeThemeChange,
} from "./client-runtime.ts";
import { clearCatalog, loadCatalog, loadConfig, saveCatalog, saveConfig } from "./client-store.ts";
import type { ResolvedRoles } from "./client-typography.ts";
import {
  DEFAULT_CONFIG,
  ROLE_IDS,
  compareConfigVersions,
  configsEqual,
  type FontCatalog,
  type FontsConfig,
  type RoleConfig,
  type RoleId,
} from "./domain.ts";
import {
  classifyFontAccessError,
  discoverLocalFonts,
  getFontAccessState,
  isElectronClient,
  watchLocalFontPermission,
  type FontAccessState,
} from "./font-discovery.ts";
import { RoleSettings } from "./components/role-settings.tsx";
import { Button } from "./components/ui/button.tsx";

function formatScanTime(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(timestamp);
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function getWriterId() {
  const key = "bbespoke-fonts:writer";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const created = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem(key, created);
  return created;
}

interface AccessCopy {
  title: string;
  description: string;
}

const PROBLEM_COPY: Record<Exclude<FontAccessState, "available">, AccessCopy> = {
  unsupported: { title: "Installed fonts unavailable", description: "This browser cannot list local fonts. Choose a generic family or type any family name." },
  insecure: { title: "Secure connection required", description: "Installed-font discovery requires HTTPS or localhost. Generic and manually entered families remain available." },
  denied: { title: "Font access denied", description: "Allow local-font access in this browser's site settings, then try again. Generic and manual choices remain available." },
  blocked: { title: "Font access blocked", description: "Browser settings or page policy currently block local-font access. Enable it if available, then try again." },
  failed: { title: "Could not load installed fonts", description: "Try again, or choose a generic family or type any family name." },
};

function fontAccessCopy(state: FontAccessState, desktop: boolean): AccessCopy {
  if (state !== "available") return PROBLEM_COPY[state];
  return {
    title: "Installed fonts",
    description: desktop
      ? "Load the fonts installed on this device. The catalog stays on this client."
      : "Allow this browser to list local fonts. Names remain on this client.",
  };
}

/** No scan button where the browser can never list fonts. */
const NO_SCAN: readonly FontAccessState[] = ["unsupported", "insecure"];

function scanButtonLabel(state: FontAccessState, hasCatalog: boolean, desktop: boolean, scanning: boolean) {
  if (scanning) return "Loading…";
  if (state !== "available") return "Try again";
  if (hasCatalog) return "Rescan fonts";
  return desktop ? "Load installed fonts" : "Allow font access";
}

/** bb's type scale tokens; without them the Interface scale controls are off. */
function hasTypeScale() {
  return typeof document === "undefined"
    || Boolean(getComputedStyle(document.documentElement).getPropertyValue("--text-sm").trim());
}

/** The theme's own typography per role, read again when the theme changes. */
function useThemeDefaults(): ResolvedRoles | null {
  const [resolved, setResolved] = useState<ResolvedRoles | null>(null);
  useEffect(() => {
    const refresh = () => {
      const next = readThemeDefaults();
      if (next) setResolved(next);
    };
    const frame = requestAnimationFrame(refresh);
    const unsubscribeTheme = subscribeThemeChange(refresh);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribeTheme();
    };
  }, []);
  return resolved;
}

/** The installed-font catalog, the browser's permission for it, and the scan that fills it. */
function useFontCatalog() {
  const [catalog, setCatalog] = useState<FontCatalog | null>(() => loadCatalog());
  const [accessState, setAccessState] = useState<FontAccessState>(() => getFontAccessState());
  const [scanStatus, setScanStatus] = useState("");
  const [scanning, setScanning] = useState(false);

  const forgetCatalog = () => {
    clearCatalog();
    setCatalog(null);
  };

  useEffect(() => {
    let dispose: () => void = () => undefined;
    let active = true;
    void watchLocalFontPermission((permission) => {
      if (!active) return;
      if (permission === "denied" || permission === "prompt") {
        forgetCatalog();
        setAccessState(permission === "denied" ? "denied" : getFontAccessState());
      } else if (permission === "granted" && getFontAccessState() === "available") {
        setAccessState("available");
      }
    }).then((nextDispose) => {
      if (active) dispose = nextDispose;
      else nextDispose();
    });
    return () => {
      active = false;
      dispose();
    };
  }, []);

  const keepCatalog = (discovered: FontCatalog) => {
    try {
      const saved = saveCatalog(discovered);
      setCatalog(saved);
      setScanStatus(`${saved.families.length} families loaded`);
    } catch {
      setCatalog(discovered);
      setScanStatus(`${discovered.families.length} families loaded for this session; the catalog could not be cached.`);
    }
    setAccessState("available");
  };

  const scanFailed = (error: unknown) => {
    const nextState = classifyFontAccessError(error);
    setAccessState(nextState);
    if (nextState === "denied" || nextState === "blocked") forgetCatalog();
    setScanStatus(nextState === "failed" ? errorText(error) : "");
  };

  const scan = async () => {
    setScanning(true);
    setScanStatus("Reading installed families…");
    try {
      keepCatalog(await discoverLocalFonts());
    } catch (error) {
      scanFailed(error);
    } finally {
      setScanning(false);
    }
  };

  return { catalog, accessState, scanStatus, scanning, scan };
}

/** The saved config, the draft being previewed, and newer saves from other windows. */
function useFontsDraft() {
  const [saved, setSaved] = useState<FontsConfig>(loadConfig);
  const [draft, setDraft] = useState<FontsConfig>(saved);
  const [status, setStatus] = useState("");
  const [externalSave, setExternalSave] = useState<FontsConfig | null>(null);
  const dirty = !configsEqual(saved, draft);

  useEffect(() => {
    previewConfig(draft);
  }, [draft]);

  useEffect(() => () => revertPreview(), []);

  useEffect(() => subscribeExternalSave((config) => {
    if (compareConfigVersions(config, saved) <= 0) return;
    setSaved(config);
    if (dirty) {
      setExternalSave(config);
      return;
    }
    setDraft(config);
  }), [dirty, saved.revision]);

  const take = (config: FontsConfig) => {
    setSaved(config);
    setDraft(config);
    setExternalSave(null);
  };

  const save = () => {
    setStatus("Saving…");
    try {
      const revision = Math.max(saved.revision + 1, Date.now());
      const next = saveConfig({ ...draft, revision, writer: getWriterId() });
      commitConfig(next);
      take(next);
      setStatus("Saved");
    } catch (error) {
      setStatus(`Could not save: ${errorText(error)}`);
    }
  };

  const discard = () => {
    setDraft(saved);
    setExternalSave(null);
    setStatus("Changes discarded");
  };

  const changeRole = (role: RoleId, roleConfig: RoleConfig) => {
    setStatus("");
    setDraft((current) => ({
      ...current,
      roles: { ...current.roles, [role]: roleConfig },
    }));
  };

  const resetAll = () => {
    setStatus("");
    setDraft({ ...DEFAULT_CONFIG, revision: draft.revision });
  };

  const takeNewer = () => {
    if (externalSave) take(externalSave);
  };

  return { draft, dirty, status, externalSave, save, discard, changeRole, resetAll, takeNewer };
}

/** The fonts editor; the settings page shows it in its Fonts tab. */
export function FontsSettings() {
  // Effects run in this order: theme read, permission watch, draft preview.
  const resolved = useThemeDefaults();
  const access = useFontCatalog();
  const fonts = useFontsDraft();
  const advancedSupported = hasTypeScale();

  return (
    <div className="fonts-settings">
      <FontsIntro catalog={access.catalog} />
      <DiscoveryPanel {...access} desktop={isElectronClient()} />
      {fonts.externalSave && <ExternalSaveNotice onUse={fonts.takeNewer} />}
      <div className="fonts-roles">
        {ROLE_IDS.map((role) => (
          <RoleSettings
            key={role}
            role={role}
            config={fonts.draft.roles[role]}
            resolved={resolved?.[role] ?? null}
            catalog={access.catalog}
            advancedSupported={advancedSupported}
            onChange={(roleConfig) => fonts.changeRole(role, roleConfig)}
          />
        ))}
      </div>
      <SaveBar {...fonts} />
    </div>
  );
}

function FontsIntro({ catalog }: { catalog: FontCatalog | null }) {
  return (
    <div className="fonts-intro">
      <p>Fonts are kept in this browser, not on the server.</p>
      <div className="fonts-catalog-status">
        <span>{catalog ? `${catalog.families.length} font families` : "No font catalog yet"}</span>
        {catalog && <small>Last scanned {formatScanTime(catalog.scannedAt)}</small>}
      </div>
    </div>
  );
}

function DiscoveryPanel({
  accessState,
  catalog,
  desktop,
  scanStatus,
  scanning,
  scan,
}: {
  accessState: FontAccessState;
  catalog: FontCatalog | null;
  desktop: boolean;
  scanStatus: string;
  scanning: boolean;
  scan: () => Promise<void>;
}) {
  const copy = fontAccessCopy(accessState, desktop);
  return (
    <div className="fonts-discovery">
      <div aria-live="polite">
        <strong>{copy.title}</strong>
        <p>{copy.description}</p>
        {scanStatus && <p className="fonts-scan-result">{scanStatus}</p>}
      </div>
      {!NO_SCAN.includes(accessState) && (
        <Button type="button" onClick={() => void scan()} disabled={scanning}>
          {scanButtonLabel(accessState, catalog !== null, desktop, scanning)}
        </Button>
      )}
    </div>
  );
}

function ExternalSaveNotice({ onUse }: { onUse: () => void }) {
  return (
    <div className="fonts-notice" role="alert">
      <div><strong>Newer settings were saved in another window.</strong><p>Your unsaved preview is still intact.</p></div>
      <Button size="small" type="button" onClick={onUse}>Use newer settings</Button>
    </div>
  );
}

function SaveBar({
  draft,
  dirty,
  status,
  save,
  discard,
  resetAll,
}: {
  draft: FontsConfig;
  dirty: boolean;
  status: string;
  save: () => void;
  discard: () => void;
  resetAll: () => void;
}) {
  return (
    <div className="fonts-savebar">
      <Button type="button" size="small" variant="quiet" disabled={configsEqual(draft, DEFAULT_CONFIG)} onClick={resetAll}>
        Reset all to theme defaults
      </Button>
      <div className="fonts-savebar-actions">
        <span role="status">{status || (dirty ? "Unsaved changes" : "All changes saved")}</span>
        <Button type="button" variant="quiet" disabled={!dirty} onClick={discard}>Discard</Button>
        <Button type="button" variant="primary" disabled={!dirty} onClick={save}>Save settings</Button>
      </div>
    </div>
  );
}
