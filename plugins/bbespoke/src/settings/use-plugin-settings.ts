// The settings as the page and the sidebar see them: bb's stored values, with each change shown
// at once while the save is on its way. A clicked value stays until bb shows
// it (or the save fails, which brings the stored value back with a message).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRpc, useSettings } from "@get-bb/plugin-sdk/app";
import type { settingsContract } from "./contract.ts";
import type { SettingKey, SettingValue } from "./all-settings.ts";
import { pruneSettled, type Values } from "./model.ts";

export type SettingChanges = Partial<Record<SettingKey, SettingValue>>;

export interface PluginSettings {
  values: Values;
  set: (key: SettingKey, value: SettingValue) => void;
  /** Saves several values in one write. */
  setMany: (changes: SettingChanges) => void;
  error: string | null;
}

function without(values: Values, keys: readonly string[]): Values {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !keys.includes(key)));
}

/** bb may store a tidied value (a clamped number); the stored one shows from then on. */
function tidied(changes: SettingChanges, stored: Readonly<Record<string, SettingValue>>): string[] {
  return Object.entries(changes)
    .filter(([key, value]) => stored[key] !== value)
    .map(([key]) => key);
}

export function usePluginSettings(): PluginSettings {
  const stored = useSettings().values;
  const rpc = useRpc<typeof settingsContract>();
  const [pending, setPending] = useState<Values>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setPending((current) => pruneSettled(current, stored)), [stored]);

  const setMany = useCallback(
    (changes: SettingChanges) => {
      setError(null);
      setPending((current) => ({ ...current, ...changes }));
      rpc.call("settings.setMany", { values: changes }).then(
        (result) => setPending((current) => without(current, tidied(changes, result.values))),
        (failure: unknown) => {
          setPending((current) => without(current, Object.keys(changes)));
          setError(failure instanceof Error ? failure.message : String(failure));
        },
      );
    },
    [rpc],
  );
  const set = useCallback((key: SettingKey, value: SettingValue) => setMany({ [key]: value }), [setMany]);

  const values = useMemo(() => ({ ...stored, ...pending }), [stored, pending]);
  return { values, set, setMany, error };
}
