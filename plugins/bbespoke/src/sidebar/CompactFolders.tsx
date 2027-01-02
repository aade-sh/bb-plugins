import { isBackgroundRowExpanded } from "./background-model.ts";
import { ChildRow, ChildRows } from "./ChildRows.tsx";
import { isExpanded } from "./expand-model.ts";
import type { ListGroup, ListRow } from "./list-model.ts";
import type { ThreadPlacement } from "./row-parts.tsx";
import { ChildToggle } from "./ThreadRow.tsx";

type Folder = Extract<ListGroup, { kind: "folder" }>;

export interface CompactSectionRows {
  folders: readonly Folder[];
  activeThreadId: string | null;
  choices: ReadonlyMap<string, boolean>;
  onToggleChildren: (threadId: string, expandedNow: boolean) => void;
}

export type CompactRowOptions = Omit<CompactSectionRows, "folders"> & { placement: ThreadPlacement };

export function CompactFolders({ folders, ...rowOptions }: CompactSectionRows & { placement: ThreadPlacement }) {
  return folders.map((folder) => (
    <div key={folder.key} className="flex flex-col gap-0.5">
      <h3 className="m-0 truncate px-2.5 pb-0.5 pt-2 text-[length:var(--bbespoke-meta)] font-normal leading-4 text-muted-foreground">
        {folder.projectName ?? "No project"}
      </h3>
      {folder.rows.map((row) => <CompactRow key={row.thread.id} row={row} {...rowOptions} />)}
    </div>
  ));
}

export function CompactRow({ row, activeThreadId, choices, onToggleChildren, placement }: { row: ListRow } & CompactRowOptions) {
  const count = row.descendants.length;
  const expand = placement === "background" ? isBackgroundRowExpanded : isExpanded;
  const expanded = count > 0 && expand(row, activeThreadId, choices.get(row.thread.id));
  const toggle = count > 0
    ? <ChildToggle count={count} expanded={expanded} onToggle={() => onToggleChildren(row.thread.id, expanded)} />
    : null;
  return (
    <div className="flex flex-col">
      <ChildRow entry={{ thread: row.thread, depth: 0 }} toggle={toggle} placement={placement} />
      {expanded ? <ChildRows entries={row.descendants} /> : null}
    </div>
  );
}
