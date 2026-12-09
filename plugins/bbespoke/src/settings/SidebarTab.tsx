// Sidebar tab: title size, machine icons, where the counts sit, the folder
// order, and the Inactive delay. The sample is the first three
// cards of your list (pinned first, then the newest), drawn by the sidebar's
// own card code with the page's values.
import { useCallback, useMemo, type CSSProperties } from "react";
import { experimental_useSidebarThreads as useSidebarThreads, type PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { buildRows } from "../sidebar/list-model.ts";
import { TITLE_SIZES, parseTitleSize, typeScale } from "../sidebar/type-scale.ts";
import { INACTIVE_AFTER, INACTIVE_TICKS, inactiveAfterLabel, type InactiveAfter } from "../sidebar/inactive-after.ts";
import { FOLDER_ORDERS, parseFolderOrder, type FolderOrder } from "../sidebar/folder-order.ts";
import { COUNTS_SIDES, parseCountsSide, type CountsSide } from "../sidebar/counts-side.ts";
import { inactiveCutoffMs, parseInactiveAfter, splitInactive } from "../sidebar/inactive-model.ts";
import { useMonitors } from "../monitor/use-monitors.ts";
import { isActive } from "../monitor/model.ts";
import { MACHINE_ICONS, type MachineIconName } from "../sidebar/machine-icons.ts";
import { MachineIcon } from "../sidebar/LucideIcon.tsx";
import { ListContext } from "../sidebar/row-parts.tsx";
import { ThreadRow } from "../sidebar/ThreadRow.tsx";
import { useListContextValue } from "../sidebar/ThreadList.tsx";
import { Field, Segmented, Split, StepField } from "./controls.tsx";
import { machineRows, withMachineIcon, type MachineRow } from "./model.ts";
import type { PluginSettings } from "./use-plugin-settings.ts";

const SAMPLE_ROWS = 3;
const FOLDER_ORDER_LABELS: Record<FolderOrder, string> = { az: "A to Z", newest: "Newest thread", custom: "Custom" };
const COUNTS_SIDE_LABELS: Record<CountsSide, string> = { left: "Left", right: "Right" };
const NAME = "name";
type IconChoice = MachineIconName | typeof NAME;
const ICON_NAMES = Object.keys(MACHINE_ICONS) as MachineIconName[];

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function threadMachines(threads: readonly PluginSidebarThread[]): string[] {
  return threads.map((thread) => thread.host?.name ?? thread.environment?.name ?? "").filter(Boolean);
}

export function SidebarTab({ settings }: { settings: PluginSettings }) {
  const { status, threads, projects } = useSidebarThreads();
  const machinesText = text(settings.values.machineIcons);
  const titleSize = parseTitleSize(settings.values.titleSize);
  const rows = useMemo(() => machineRows(machinesText, threadMachines(threads)), [machinesText, threads]);
  const inactiveNote = useInactiveNote(threads, projects);
  const countsSide = parseCountsSide(settings.values.countsSide);
  const sample = (
    <SidebarSample
      threads={threads}
      projects={projects}
      status={status}
      titleSize={titleSize}
      machinesText={machinesText}
      countsSide={countsSide}
    />
  );
  const controls = (
    <>
      <Field label="Title size" note="Every other line in the list is 2px smaller.">
        <Segmented
          label="Title size"
          value={titleSize}
          choices={TITLE_SIZES.map((size) => ({ value: size, label: size }))}
          onChange={(size) => settings.set("titleSize", size)}
        />
      </Field>
      <Field label="Machines" note="Aa shows the machine's name instead of an icon.">
        <MachineList rows={rows} onChange={(key, icon) => settings.set("machineIcons", withMachineIcon(rows, key, icon))} />
      </Field>
      <Field label="Counts" note="Where the PR and sub-session counts sit on a card's small line.">
        <Segmented
          label="Counts"
          value={countsSide}
          choices={COUNTS_SIDES.map((side) => ({ value: side, label: COUNTS_SIDE_LABELS[side] }))}
          onChange={(side) => settings.set("countsSide", side)}
        />
      </Field>
      <Field label="Folder order" note="To set Custom, drag a folder by its grip in the sidebar. Inside a folder, a thread moves up only when it finishes or needs you.">
        <Segmented
          label="Folder order"
          value={parseFolderOrder(settings.values.folderOrder)}
          choices={FOLDER_ORDERS.map((order) => ({ value: order, label: FOLDER_ORDER_LABELS[order] }))}
          onChange={(order) => settings.set("folderOrder", order)}
        />
      </Field>
      <StepField
        label="Move to Inactive after"
        steps={INACTIVE_AFTER}
        value={parseInactiveAfter(settings.values.inactiveAfter)}
        describe={inactiveAfterLabel}
        ticks={INACTIVE_TICKS}
        note={inactiveNote}
        onCommit={(after) => settings.set("inactiveAfter", after)}
      />
    </>
  );
  return <Split controls={controls} sample={sample} />;
}

/** The note under the Inactive slider: how many of your threads the step would move now. */
function useInactiveNote(
  threads: ReturnType<typeof useSidebarThreads>["threads"],
  projects: ReturnType<typeof useSidebarThreads>["projects"],
): (after: InactiveAfter) => string {
  const monitors = useMonitors();
  const rows = useMemo(() => buildRows(threads, projects, ""), [threads, projects]);
  return useCallback(
    (after: InactiveAfter) => {
      if (after === "never") return "The Inactive section is off. Every thread stays in its folder.";
      const now = Date.now();
      const isMonitoring = (threadId: string) => {
        const monitor = monitors.get(threadId);
        return monitor !== undefined && isActive(monitor, now);
      };
      const rules = { now, cutoffMs: inactiveCutoffMs(after), activeThreadId: null, isMonitoring };
      const count = splitInactive(rows, rules).inactiveCount;
      return `Threads unchanged for ${inactiveAfterLabel(after)} or more go to Inactive: ${count} of your ${rows.length} now.`;
    },
    [rows, monitors],
  );
}

function MachineList({ rows, onChange }: { rows: MachineRow[]; onChange: (key: string, icon: MachineIconName | null) => void }) {
  if (rows.length === 0) return <span className="bbespoke-set-note">No machines yet.</span>;
  const choices = [
    ...ICON_NAMES.map((icon) => ({ value: icon as IconChoice, title: icon, label: <MachineIcon name={icon} className="bbespoke-set-icon" /> })),
    { value: NAME as IconChoice, title: "Show the name", label: "Aa" },
  ];
  return (
    <div className="bbespoke-set-machines">
      {rows.map((row) => (
        <div key={row.key} className="bbespoke-set-machine">
          <span>{row.label}</span>
          <Segmented
            label={`${row.label} icon`}
            value={row.icon ?? NAME}
            choices={choices}
            onChange={(choice) => onChange(row.key, choice === NAME ? null : choice)}
          />
        </div>
      ))}
    </div>
  );
}

function SidebarSample({
  threads,
  projects,
  status,
  titleSize,
  machinesText,
  countsSide,
}: {
  threads: ReturnType<typeof useSidebarThreads>["threads"];
  projects: ReturnType<typeof useSidebarThreads>["projects"];
  status: ReturnType<typeof useSidebarThreads>["status"];
  titleSize: string;
  machinesText: string;
  countsSide: CountsSide;
}) {
  const context = useListContextValue(null, noop, threads, status, machinesText, countsSide);
  const rows = useMemo(() => buildRows(threads, projects, "").slice(0, SAMPLE_ROWS), [threads, projects]);
  if (rows.length === 0) return <span className="bbespoke-set-note">Your newest threads show here.</span>;
  return (
    <ListContext.Provider value={context}>
      {/* inert: a sample to look at; the cards do not open threads from here. */}
      <div inert data-bbespoke-list="" className="bbespoke-set-sidebar" style={typeScale(titleSize) as CSSProperties}>
        {rows.map((row, index) => (
          <ThreadRow
            key={row.thread.id}
            row={row}
            expanded={false}
            showDivider={index > 0}
            showProject={false}
            onToggleChildren={noop}
          />
        ))}
      </div>
    </ListContext.Provider>
  );
}

function noop() {}
