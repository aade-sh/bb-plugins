// The Inactive section at the bottom of the list: threads that sat unchanged
// past the "Move to Inactive after" setting (inactive-model.ts). Closed by
// default; the heading opens it, and the choice is remembered in this browser.
// Open, each folder is a small label over one-line rows like sub-sessions; a
// row with sub-sessions has the cards' count, which shows them under it:
//   🕘 Inactive                          7 ›
//   campfire
//   ▭  MCP service on Cloud Run  ⑂ 2 ▾  6d ✳
import { LucideIcon } from "./LucideIcon.tsx";
import { GroupCount } from "./row-parts.tsx";
import { CompactFolders, type CompactSectionRows } from "./CompactFolders.tsx";

export function InactiveSection({
  count,
  open,
  onToggle,
  ...rows
}: {
  count: number;
  open: boolean;
  onToggle: () => void;
} & CompactSectionRows) {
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
      {open ? <CompactFolders {...rows} placement="listed" /> : null}
    </section>
  );
}
