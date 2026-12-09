// The icon rail on the sidebar's left edge, drawn with Lucide icons. Each
// button runs bb's own action for its destination; bb draws Settings at the
// bottom of the column, and this plugin's own settings button sits just above
// it. New thread lives in TopBar, so the rail leaves it out.
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  experimental_SidebarNavigationIcon as NavigationIcon,
  experimental_useSidebarNavigation as useSidebarNavigation,
  experimental_useSidebarNavigationSplit as useSidebarNavigationSplit,
  useBbNavigate,
  type ExperimentalSidebarNavigationItem,
  type ExperimentalSidebarNavigationProps,
} from "@get-bb/plugin-sdk/app";
import { LucideIcon } from "./LucideIcon.tsx";
import { badgeCountText, railIcon } from "./rail-icons.ts";
import { targetOf, withShortcut, type NavTarget } from "./nav-model.ts";
import { portalScopeProps } from "./portal-scope.ts";
import { cx } from "./hooks.ts";
import { MOTION_FLAGS, toggleMotion, useMotionOn } from "../chat/motion-flags.ts";

type Item = ExperimentalSidebarNavigationItem;
type Activate = (item: Item, target: NavTarget) => void;

const BUTTON =
  "relative grid size-[30px] shrink-0 cursor-pointer place-items-center rounded-[4px] text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-1 focus-visible:ring-sidebar-ring disabled:cursor-default disabled:opacity-50";
const ACTIVE = "bg-foreground/[0.12] text-foreground hover:bg-foreground/[0.12]";
const RAIL_ICON = "size-[18px]";
const RAIL_STROKE = 1.6;

export function RailNavigation(_props: ExperimentalSidebarNavigationProps) {
  const { items, activeItemId, isHomeActive, isShortcutModifierHeld, actions } = useSidebarNavigation();
  const railItems = items.filter((item) => item.action.kind !== "new-thread");
  const activate: Activate = (item, target) => actions.activate(item.id, { target });
  return (
    <nav aria-label="Navigation" className="flex h-full flex-col items-center gap-[3px] py-2">
      <button
        type="button"
        aria-label="Home"
        title="Home"
        aria-current={isHomeActive ? "page" : undefined}
        onClick={(event) => actions.goHome({ target: event.metaKey || event.ctrlKey ? "tab" : "current" })}
        className={cx(BUTTON, isHomeActive && ACTIVE)}
      >
        <LucideIcon name="house" className={RAIL_ICON} strokeWidth={RAIL_STROKE} />
      </button>
      {railItems
        .filter((item) => item.isVisible)
        .map((item) => (
          <RailItem
            key={item.id}
            item={item}
            isActive={item.id === activeItemId}
            showShortcut={isShortcutModifierHeld}
            onActivate={activate}
          />
        ))}
      <MoreMenu hidden={railItems.filter((item) => !item.isVisible)} onActivate={activate} onCustomize={actions.openCustomize} />
      {/* Pushes the plugin's settings button to the bottom, above bb's Settings. */}
      <span aria-hidden className="flex-1" />
      <MotionSwitches />
      <PluginSettingsButton />
    </nav>
  );
}

function RailItem({
  item,
  isActive,
  showShortcut,
  onActivate,
}: {
  item: Item;
  isActive: boolean;
  showShortcut: boolean;
  onActivate: Activate;
}) {
  const split = useSidebarNavigationSplit(item.id);
  return (
    <button
      type="button"
      aria-label={item.badge ? `${item.label}, ${item.badge.label}` : item.label}
      title={tooltip(item)}
      aria-current={isActive ? "page" : undefined}
      aria-keyshortcuts={item.shortcut?.ariaKeyShortcuts}
      disabled={item.isDisabled || item.isLoading}
      {...split.splitProps}
      onClick={(event) => onActivate(item, targetOf(event))}
      className={cx(BUTTON, isActive && ACTIVE)}
    >
      <ItemIcon item={item} className={RAIL_ICON} />
      <Badge badge={item.badge} />
      {showShortcut && item.shortcut ? <ShortcutPill label={item.shortcut.label} /> : null}
    </button>
  );
}

function tooltip(item: Item): string {
  return withShortcut(item.badge ? `${item.label} · ${item.badge.label}` : item.label, item.shortcut);
}

/** A Lucide icon for destinations we know; bb's own icon for the rest. */
function ItemIcon({ item, className }: { item: Item; className: string }) {
  const name = railIcon(item);
  return name ? (
    <LucideIcon name={name} className={className} strokeWidth={RAIL_STROKE} />
  ) : (
    <NavigationIcon icon={item.icon} className={className} />
  );
}

const BADGE_TONE: Record<NonNullable<NonNullable<Item["badge"]>["tone"]>, string> = {
  critical: "bg-[color:var(--destructive)]",
  warning: "bg-[color:var(--attention)]",
  neutral: "bg-muted-foreground",
};

/** A count ("3", "9+") or, without one, a dot. The label is in the button's name, so this is hidden from screen readers. */
function Badge({ badge }: { badge: Item["badge"] }) {
  if (!badge) return null;
  const tone = BADGE_TONE[badge.tone ?? "neutral"];
  const count = badgeCountText(badge.count);
  if (!count) return <span aria-hidden className={cx("absolute right-1 top-1 size-1.5 rounded-full", tone)} />;
  return (
    <span
      aria-hidden
      className={cx(
        "absolute -right-0.5 -top-0.5 min-w-3.5 rounded-[4px] px-0.5 text-center text-[9px] font-semibold leading-[14px] text-background",
        tone,
      )}
    >
      {count}
    </span>
  );
}

function ShortcutPill({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      className="absolute -bottom-1 -right-1 rounded-[4px] bg-popover px-1 text-[9px] leading-3 text-popover-foreground shadow"
    >
      {label}
    </span>
  );
}

const MENU_ITEM =
  "flex h-7 cursor-pointer select-none items-center gap-2 rounded-[4px] px-2 outline-none data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground";

/** Hidden destinations stay reachable here, with bb's Customize editor at the end. */
function MoreMenu({ hidden, onActivate, onCustomize }: { hidden: Item[]; onActivate: Activate; onCustomize: () => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" aria-label="More" title="More" className={BUTTON}>
          <LucideIcon name="ellipsis" className={RAIL_ICON} strokeWidth={RAIL_STROKE} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          {...portalScopeProps()}
          side="right"
          align="start"
          sideOffset={8}
          className="z-50 min-w-48 rounded-[4px] border border-border bg-popover p-1 text-[13px] text-popover-foreground shadow-md"
        >
          {hidden.map((item) => (
            <DropdownMenu.Item
              key={item.id}
              disabled={item.isDisabled}
              onSelect={() => onActivate(item, "current")}
              className={MENU_ITEM}
            >
              <ItemIcon item={item} className="size-4 text-muted-foreground" />
              {item.label}
            </DropdownMenu.Item>
          ))}
          {hidden.length > 0 ? <DropdownMenu.Separator className="my-1 h-px bg-border" /> : null}
          <DropdownMenu.Item onSelect={onCustomize} className={MENU_ITEM}>
            Customize…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// TEMPORARY: one switch per chat motion, for side-by-side testing (motion-flags.ts).
function MotionSwitches() {
  return (
    <>
      <span aria-hidden className="my-1 h-px w-4 bg-border" />
      {MOTION_FLAGS.map((flag) => (
        <MotionSwitch key={flag.id} flag={flag} />
      ))}
    </>
  );
}

function MotionSwitch({ flag }: { flag: (typeof MOTION_FLAGS)[number] }) {
  const on = useMotionOn(flag.id);
  const label = `Test: ${flag.label} ${on ? "on" : "off"}`;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      title={label}
      onClick={() => toggleMotion(flag.id)}
      className={cx(BUTTON, on && ACTIVE)}
    >
      <LucideIcon name={flag.icon} className={RAIL_ICON} strokeWidth={RAIL_STROKE} />
    </button>
  );
}

const PLUGIN_SETTINGS_PATH = "/settings/plugins/bbespoke";
type SettingsNavigate = { experimental_toSettings?: () => void };

/**
 * Opens this plugin's page in bb's settings. Newer bb has a navigation call
 * for it; older bb (0.50) has none, so the button changes the address the way
 * bb's router expects (a history entry and a popstate event).
 */
function PluginSettingsButton() {
  const navigate = useBbNavigate() as unknown as SettingsNavigate;
  const open = () => {
    if (navigate.experimental_toSettings) return navigate.experimental_toSettings();
    window.history.pushState(null, "", PLUGIN_SETTINGS_PATH);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  return (
    <button type="button" aria-label="BBespoke settings" title="BBespoke settings" onClick={open} className={BUTTON}>
      <LucideIcon name="paintbrush-vertical" className={RAIL_ICON} strokeWidth={RAIL_STROKE} />
    </button>
  );
}
