import type { BackgroundSignal } from "./background-model.ts";
import { CompactRow, type CompactRowOptions } from "./CompactFolders.tsx";
import type { ListRow } from "./list-model.ts";
import { LucideIcon } from "./LucideIcon.tsx";
import { GroupCount } from "./row-parts.tsx";

const SIGNAL_LABEL = {
  attention: "Needs attention",
  unread: "Unread results",
};

export function BackgroundSection({
  count,
  signal,
  open,
  onToggle,
  rows,
  ...rowOptions
}: {
  count: number;
  signal: BackgroundSignal;
  open: boolean;
  onToggle: () => void;
  rows: readonly ListRow[];
} & Omit<CompactRowOptions, "placement">) {
  if (count === 0) return null;
  const status = signal ? `, ${SIGNAL_LABEL[signal]}` : "";
  return (
    <section data-bbespoke-background="" aria-label="Background threads" className="mt-3 flex flex-col">
      <h2 className="m-0">
        <button
          type="button"
          aria-label={`Background, ${count} ${count === 1 ? "thread" : "threads"}${status}`}
          aria-expanded={open}
          onClick={onToggle}
          className="group/heading flex w-full items-center gap-1.5 rounded-[4px] px-2.5 pb-1.5 pt-2 text-left text-[length:var(--bbespoke-meta)] font-medium leading-4 text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
        >
          <LucideIcon name="layers-2" className="size-3 shrink-0 opacity-70" />
          Background
          {signal ? (
            <span
              data-bbespoke-background-dot={signal}
              aria-hidden
              className="size-1.5 shrink-0 rounded-full"
            />
          ) : null}
          <GroupCount count={count} />
          <LucideIcon name={open ? "chevron-down" : "chevron-right"} className="size-3 shrink-0 opacity-70" />
        </button>
      </h2>
      {open ? (
        <div className="flex flex-col gap-0.5">
          {rows.map((row) => <CompactRow key={row.thread.id} row={row} placement="background" {...rowOptions} />)}
        </div>
      ) : null}
    </section>
  );
}
