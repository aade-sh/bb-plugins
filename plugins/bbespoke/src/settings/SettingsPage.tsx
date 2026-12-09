// The plugin's settings page (Settings → Plugins → BBespoke): one tab per
// part, controls on the left and a live sample on the right. It takes the
// place of bb's flat settings list, which settings.css hides on this page.
import { useState, type ComponentType } from "react";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import type { LucideName } from "../sidebar/lucide-icons.ts";
import { cx } from "../sidebar/hooks.ts";
import { FontsSettings } from "../fonts/FontsSettings.tsx";
import { Switch } from "./controls.tsx";
import { usePluginSettings, type PluginSettings } from "./use-plugin-settings.ts";
import { SidebarTab } from "./SidebarTab.tsx";
import { ChatTab } from "./ChatTab.tsx";
import { KeysTab } from "./KeysTab.tsx";
import { PreviewTab } from "./PreviewTab.tsx";

interface Tab {
  id: string;
  label: string;
  icon: LucideName;
  Body: ComponentType<{ settings: PluginSettings }>;
}

const TABS: readonly Tab[] = [
  { id: "sidebar", label: "Sidebar", icon: "panel-left", Body: SidebarTab },
  { id: "chat", label: "Chat", icon: "message-square", Body: ChatTab },
  { id: "fonts", label: "Fonts", icon: "type", Body: FontsSettings },
  { id: "keys", label: "Keys", icon: "keyboard", Body: KeysTab },
  { id: "preview", label: "Preview", icon: "file-text", Body: PreviewTab },
];

const TAB_KEY = "bbespoke:settings-tab";

function readTab(): string {
  try {
    const saved = localStorage.getItem(TAB_KEY);
    return TABS.some((tab) => tab.id === saved) ? saved! : TABS[0]!.id;
  } catch {
    return TABS[0]!.id;
  }
}

function useTab(): [string, (id: string) => void] {
  const [tab, setTab] = useState(readTab);
  const choose = (id: string) => {
    setTab(id);
    try {
      localStorage.setItem(TAB_KEY, id);
    } catch {
      // Private windows may refuse storage; the tab still changes.
    }
  };
  return [tab, choose];
}

export function SettingsPage() {
  const settings = usePluginSettings();
  const [tabId, setTab] = useTab();
  const tab = TABS.find((entry) => entry.id === tabId) ?? TABS[0]!;
  return (
    <div data-bbespoke-settings="" className="bbespoke-set">
      <div role="tablist" aria-label="BBespoke settings" className="bbespoke-set-tabs">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={entry.id === tab.id}
            className={cx(entry.id === tab.id && "is-on")}
            onClick={() => setTab(entry.id)}
          >
            <LucideIcon name={entry.icon} className="bbespoke-set-icon" />
            {entry.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab.label}>
        <tab.Body settings={settings} />
      </div>
      {settings.error ? (
        <p role="alert" className="bbespoke-set-error">
          Could not save: {settings.error}
        </p>
      ) : null}
      <div className="bbespoke-set-footer">
        <LucideIcon name="wrench" className="bbespoke-set-icon" />
        <span>Page snapshots for the UI audit</span>
        <Switch label="Page snapshots" on={settings.values.devSnapshots === true} onChange={(on) => settings.set("devSnapshots", on)} />
      </div>
    </div>
  );
}
