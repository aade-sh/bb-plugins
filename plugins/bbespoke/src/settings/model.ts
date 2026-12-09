// Pure helpers for the settings page: saved-value bookkeeping, the machine
// icon list, and the keys BBespoke leaves to bb.
import { NORMAL_KEYS, parseDisabledKeys } from "../keys/config.ts";
import { isMachineIcon, parseMachineIcons, type MachineIconName } from "../sidebar/machine-icons.ts";
import type { SettingKey, SettingValue } from "./all-settings.ts";

export type Values = Readonly<Record<string, SettingValue | undefined>>;

/** Clicked values the server already shows are no longer pending. */
export function pruneSettled(pending: Values, values: Values | undefined): Values {
  const left = Object.entries(pending).filter(([key, value]) => values?.[key] !== value);
  return left.length === Object.keys(pending).length ? pending : Object.fromEntries(left);
}

/** A select option as the page names it: "drive" reads "Drive"; "bb" stays "bb". */
export function choiceLabel(value: string): string {
  return value === "bb" ? value : value.charAt(0).toUpperCase() + value.slice(1);
}

/** The chat restyle's on/off parts on the Chat tab, grouped by where they show. */
export const CHAT_PARTS: readonly (readonly [string, readonly (readonly [SettingKey, string])[]])[] = [
  ["Messages", [["userBubbles", "Message bubbles"], ["bottomAnchor", "Start at the bottom"], ["noJumps", "No jumps"], ["workingInGaps", "Working… between steps"], ["codeChips", "Code chips"], ["streamingCaret", "Streaming caret"], ["messageActions", "Action tooltips"], ["selectionPill", "Selection pill"], ["unreadMarker", "No “New” divider"]]],
  ["Work rows", [["workRows", "Compact rows"], ["treeLines", "Tree lines"], ["shimmer", "Label shimmer"]]],
  ["Message box", [["promptBar", "Raised box"], ["mergedBanners", "One card for banners"], ["sideChatWidth", "Side chat width"]]],
  ["Rest of bb", [["appChrome", "Menus and dialogs"], ["threadPanel", "Info panel"], ["lucideIcons", "Lucide icons"], ["approvalCard", "Approval cards"]]],
];

export interface MachineRow {
  /** Lower-case, as the setting stores it. */
  key: string;
  /** As bb shows it, when a thread names the machine; else the key. */
  label: string;
  icon: MachineIconName | null;
}

/**
 * One row per machine: those the setting names first, in its order, then any
 * other machine a thread runs on, in the order the threads name them.
 */
export function machineRows(settingText: string | undefined, threadMachines: readonly string[]): MachineRow[] {
  const icons = parseMachineIcons(settingText);
  const labels = new Map<string, string>();
  for (const name of threadMachines) {
    const key = name.trim().toLowerCase();
    if (key && !labels.has(key)) labels.set(key, name.trim());
  }
  const keys = [...new Set([...icons.keys(), ...labels.keys()])];
  return keys.map((key) => ({ key, label: labels.get(key) ?? key, icon: icons.get(key) ?? null }));
}

/** The setting text after one machine's icon changes; null shows its name instead. */
export function withMachineIcon(rows: readonly MachineRow[], key: string, icon: MachineIconName | null): string {
  return rows
    .map((row) => (row.key === key ? { ...row, icon } : row))
    .filter((row) => row.icon !== null && isMachineIcon(row.icon))
    .map((row) => `${row.key}=${row.icon}`)
    .join(", ");
}

/** The Disabled keys text after one key is clicked: on becomes off, off becomes on. */
export function toggleDisabledKey(current: string, key: string): string {
  const off = new Set(parseDisabledKeys(current));
  if (off.has(key)) off.delete(key);
  else off.add(key);
  return NORMAL_KEYS.filter((k) => off.has(k)).join("");
}
