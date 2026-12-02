// The sidebar header row, after T3 Code: search on the left, a small
// new-thread button on the right. bb draws this row under the macOS title bar
// on wide windows, and between the sidebar toggle and back/forward elsewhere.
import type { CSSProperties, MouseEvent } from "react";
import {
  experimental_useSidebarNavigation as useSidebarNavigation,
  useBbNavigate,
  useSettings,
  type ExperimentalSidebarHeaderProps,
  type ExperimentalSidebarNavigationItem,
} from "@get-bb/plugin-sdk/app";
import { typeScale } from "./type-scale.ts";
import { useRegisterTopBar, useSearchQuery } from "./hooks.ts";
import { SearchInput } from "./SearchField.tsx";
import { LucideIcon } from "./LucideIcon.tsx";

export function TopBar({ controlSize }: ExperimentalSidebarHeaderProps) {
  const { values } = useSettings();
  const [query, setQuery] = useSearchQuery();
  useRegisterTopBar();
  const style = { ...typeScale(values?.titleSize), height: controlSize } as CSSProperties;
  return (
    // bb's header row starts 9px and ends 12.5px from the sidebar's edges, and a
    // card's content sits 10.5px inside the card. With the list's side inset
    // (--aade-inset), these paddings line the search icon up with the cards'
    // project chip and the New thread icon with their status and agent icons
    // (measured in the desktop app).
    <div data-aade-header-search="" style={style} className="flex w-full min-w-0 items-center gap-1 pr-[calc(var(--aade-inset,8px)-2px)]">
      <SearchInput
        value={query}
        onChange={setQuery}
        className="h-full flex-1 pl-[calc(var(--aade-inset,8px)+1.5px)] pr-2"
      />
      <NewThreadButton size={controlSize} />
    </div>
  );
}

/** bb's own New thread item, so its behavior and shortcut stay bb's; a plain compose link if bb has none. */
function NewThreadButton({ size }: { size: number }) {
  const { items, actions } = useSidebarNavigation();
  const navigate = useBbNavigate();
  const item = items.find((candidate) => candidate.action.kind === "new-thread") ?? null;
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!item) return navigate.toCompose({ focusPrompt: true });
    actions.activate(item.id, { target: event.metaKey || event.ctrlKey ? "split" : "current" });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={item?.isDisabled === true}
      aria-label={item?.label ?? "New thread"}
      aria-keyshortcuts={item?.shortcut?.ariaKeyShortcuts}
      title={buttonTitle(item)}
      style={{ width: size, height: size }}
      className="flex shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground disabled:cursor-default disabled:opacity-50"
    >
      <LucideIcon name="square-pen" className="size-[var(--bb-sidebar-control-icon-size,16px)]" />
    </button>
  );
}

function buttonTitle(item: ExperimentalSidebarNavigationItem | null): string {
  const label = item?.label ?? "New thread";
  return item?.shortcut ? `${label} (${item.shortcut.label})` : label;
}
