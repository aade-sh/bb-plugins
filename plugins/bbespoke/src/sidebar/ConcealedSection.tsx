// The Hidden section at the bottom of the list, below Inactive: threads the
// user chose to put aside. Closed by default; the heading matches Inactive's,
// with an eye-off icon and an amber dot when a row calls for the user.
import type { ListGroup, ListRow } from "./list-model.ts";
import { isExpanded } from "./expand-model.ts";
import { ChildRow, ChildRows } from "./ChildRows.tsx";
import { ChildToggle } from "./ThreadRow.tsx";
import { LucideIcon } from "./LucideIcon.tsx";
import { GroupCount } from "./row-parts.tsx";

type Folder = Extract<ListGroup, { kind: "folder" }>;

interface SubSessionChoices {
  activeThreadId: string | null;
  choices: ReadonlyMap<string, boolean>;
  onToggleChildren: (threadId: string, expandedNow: boolean) => void;
}

export function ConcealedSection({
  folders,
  count,
  needsYouCount,
  open,
  onToggle,
  ...subSessions
}: {
  folders: readonly Folder[];
  count: number;
  needsYouCount: number;
  open: boolean;
  onToggle: () => void;
} & SubSessionChoices) {
  if (count === 0) return null;
  const needsLabel = `${needsYouCount} ${needsYouCount === 1 ? "needs" : "need"} you`;
  return (
    <section data-bbespoke-concealed="" aria-label="Hidden threads" className="mt-3 flex flex-col">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="group/heading flex w-full items-center gap-1.5 rounded-[4px] px-2.5 pb-1.5 pt-2 text-left text-[length:var(--bbespoke-meta)] font-medium leading-4 text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
        >
          <LucideIcon name="eye-off" className="size-3 shrink-0 opacity-70" />
          Hidden
          {needsYouCount > 0 ? (
            <span data-bbespoke-concealed-dot="" aria-label={needsLabel} className="size-1.5 shrink-0 rounded-full" />
          ) : null}
          <GroupCount count={count} />
          <LucideIcon name={open ? "chevron-down" : "chevron-right"} className="size-3 shrink-0 opacity-70" />
        </button>
      </h2>
      {open ? folders.map((folder) => <ConcealedFolder key={folder.key} folder={folder} {...subSessions} />) : null}
    </section>
  );
}

function ConcealedFolder({ folder, ...subSessions }: { folder: Folder } & SubSessionChoices) {
  return (
    <div className="flex flex-col gap-0.5">
      <h3 className="m-0 truncate px-2.5 pb-0.5 pt-2 text-[length:var(--bbespoke-meta)] font-normal leading-4 text-muted-foreground">
        {folder.projectName ?? "No project"}
      </h3>
      {folder.rows.map((row) => (
        <ConcealedRow key={row.thread.id} row={row} {...subSessions} />
      ))}
    </div>
  );
}

function ConcealedRow({ row, activeThreadId, choices, onToggleChildren }: { row: ListRow } & SubSessionChoices) {
  const count = row.descendants.length;
  const expanded = count > 0 && isExpanded(row, activeThreadId, choices.get(row.thread.id));
  const toggle =
    count > 0 ? <ChildToggle count={count} expanded={expanded} onToggle={() => onToggleChildren(row.thread.id, expanded)} /> : null;
  return (
    <div className="flex flex-col">
      <ChildRow entry={{ thread: row.thread, depth: 0 }} toggle={toggle} concealAction="show" />
      {expanded ? <ChildRows entries={row.descendants} /> : null}
    </div>
  );
}
