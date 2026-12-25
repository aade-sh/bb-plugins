// The Inactive section at the bottom of the list: threads that sat unchanged
// past the "Move to Inactive after" setting (inactive-model.ts). Closed by
// default; the heading opens it, and the choice is remembered in this browser.
// Open, each folder is a small label over one-line rows like sub-sessions; a
// row with sub-sessions has the cards' count, which shows them under it:
//   🕘 Inactive                          7 ›
//   campfire
//   ▭  MCP service on Cloud Run  ⑂ 2 ▾  6d ✳
import type { ListGroup, ListRow } from "./list-model.ts";
import { isExpanded } from "./expand-model.ts";
import { ChildRow, ChildRows } from "./ChildRows.tsx";
import { ChildToggle } from "./ThreadRow.tsx";
import { LucideIcon } from "./LucideIcon.tsx";
import { GroupCount } from "./row-parts.tsx";

type Folder = Extract<ListGroup, { kind: "folder" }>;

/** The sub-session open/closed choices, shared with the cards above. */
interface SubSessionChoices {
  activeThreadId: string | null;
  choices: ReadonlyMap<string, boolean>;
  onToggleChildren: (threadId: string, expandedNow: boolean) => void;
}

export function InactiveSection({
  folders,
  count,
  open,
  onToggle,
  ...subSessions
}: {
  folders: readonly Folder[];
  count: number;
  open: boolean;
  onToggle: () => void;
} & SubSessionChoices) {
  if (count === 0) return null;
  return (
    <section data-bbespoke-inactive="" aria-label="Inactive threads" className="mt-3 flex flex-col">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="group/heading flex w-full items-center gap-1.5 rounded-[4px] px-2.5 pb-1.5 pt-2 text-left text-[length:var(--bbespoke-meta)] font-medium leading-4 text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
        >
          <LucideIcon name="history" className="size-3 shrink-0 opacity-70" />
          Inactive
          <GroupCount count={count} />
          <LucideIcon name={open ? "chevron-down" : "chevron-right"} className="size-3 shrink-0 opacity-70" />
        </button>
      </h2>
      {open ? folders.map((folder) => <InactiveFolder key={folder.key} folder={folder} {...subSessions} />) : null}
    </section>
  );
}

function InactiveFolder({ folder, ...subSessions }: { folder: Folder } & SubSessionChoices) {
  return (
    <div className="flex flex-col gap-0.5">
      <h3 className="m-0 truncate px-2.5 pb-0.5 pt-2 text-[length:var(--bbespoke-meta)] font-normal leading-4 text-muted-foreground">
        {folder.projectName ?? "No project"}
      </h3>
      {folder.rows.map((row) => (
        <InactiveRow key={row.thread.id} row={row} {...subSessions} />
      ))}
    </div>
  );
}

function InactiveRow({ row, activeThreadId, choices, onToggleChildren }: { row: ListRow } & SubSessionChoices) {
  const count = row.descendants.length;
  const expanded = count > 0 && isExpanded(row, activeThreadId, choices.get(row.thread.id));
  const toggle =
    count > 0 ? <ChildToggle count={count} expanded={expanded} onToggle={() => onToggleChildren(row.thread.id, expanded)} /> : null;
  return (
    <div className="flex flex-col">
      <ChildRow entry={{ thread: row.thread, depth: 0 }} toggle={toggle} concealAction="hide" />
      {expanded ? <ChildRows entries={row.descendants} /> : null}
    </div>
  );
}
