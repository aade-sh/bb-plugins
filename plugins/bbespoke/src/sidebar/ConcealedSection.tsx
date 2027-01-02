// The Hidden section at the bottom of the list, below Inactive: threads the
// user chose to put aside. Closed by default; the heading matches Inactive's,
// with an eye-off icon and an amber dot when a row calls for the user.
import { LucideIcon } from "./LucideIcon.tsx";
import { GroupCount } from "./row-parts.tsx";
import { CompactFolders, type CompactSectionRows } from "./CompactFolders.tsx";

export function ConcealedSection({
  count,
  needsYouCount,
  open,
  onToggle,
  ...rows
}: {
  count: number;
  needsYouCount: number;
  open: boolean;
  onToggle: () => void;
} & CompactSectionRows) {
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
      {open ? <CompactFolders {...rows} placement="hidden" /> : null}
    </section>
  );
}
