// Normal-mode keys for bb, active while focus is outside a text field.
// bb's composer already blurs itself on Esc, so Esc then a key below works.
//
//   f        hints: type a label to click or focus an element
//   j / k    scroll down / up
//   d / u    scroll half a screen down / up
//   gg / G   scroll to top / bottom
//   i        focus the composer

import { parseSettings, type Config } from "./config.ts";
import { createHints, isEditable } from "./hints.ts";
import { cancelPin, rememberScrollTarget, scrollBy, type ScrollCommand } from "./scroll.ts";
import { buildCss } from "./style.ts";

export const G_TIMEOUT_MS = 800;

export type Action = { kind: "hints" } | { kind: "composer" } | { kind: "scroll"; command: ScrollCommand };

/** What each single key does. `g` is not here: it waits for a second `g` (routeG). */
const KEY_ACTIONS: Readonly<Record<string, Action>> = {
  f: { kind: "hints" },
  i: { kind: "composer" },
  j: { kind: "scroll", command: "down" },
  k: { kind: "scroll", command: "up" },
  d: { kind: "scroll", command: "halfDown" },
  u: { kind: "scroll", command: "halfUp" },
  G: { kind: "scroll", command: "bottom" },
};
const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock"]);

type KeyInput = Pick<KeyboardEvent, "key" | "altKey" | "metaKey" | "ctrlKey" | "isComposing" | "timeStamp">;
type Route = { action: Action | null; handled: boolean; lastG: number };

/** A plain key, outside a text field, that the Disabled keys setting does not leave to bb. */
function isOurs(e: KeyInput, typing: boolean, disabled: string): boolean {
  if (typing || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return false;
  return !(e.key.length === 1 && disabled.includes(e.key));
}

/** The second `g` in time scrolls to the top; otherwise this `g` starts a new wait. */
function routeG(e: KeyInput, lastG: number): Route {
  if (lastG && e.timeStamp - lastG < G_TIMEOUT_MS) return { action: { kind: "scroll", command: "top" }, handled: true, lastG: 0 };
  return { action: null, handled: true, lastG: e.timeStamp };
}

/**
 * Normal-mode routing without DOM access. `lastG` is the timestamp of a
 * pending first `g` (0 = none); any other key except a bare modifier cancels
 * it. `typing` = focus is in a text field or a typeahead popup. `handled` =
 * the key belongs to this plugin and must not reach bb or the page. A key in
 * `disabled` is not ours: it passes through untouched.
 */
export function routeKey(
  e: KeyInput,
  lastG: number,
  typing: boolean,
  disabled = "",
): Route {
  const ignore = { action: null, handled: false, lastG: MODIFIER_KEYS.has(e.key) ? lastG : 0 };
  if (!isOurs(e, typing, disabled)) return ignore;
  if (e.key === "g") return routeG(e, lastG);
  const action = Object.hasOwn(KEY_ACTIONS, e.key) ? KEY_ACTIONS[e.key] : undefined;
  return action ? { action, handled: true, lastG: 0 } : ignore;
}

// Open menus and listboxes use letters for typeahead.
const TYPEAHEAD = "[role=menu],[role=listbox]";
// Contract with other plugins: a container with this attribute handles its own
// keys (for example a list that uses j/k, G, gg, u). Plain keys typed inside it pass through.
const PASSTHROUGH = "[data-bbespoke-keys-passthrough]";

/** Focus is somewhere that consumes letters; looks through shadow roots. */
function isTyping(e: KeyboardEvent): boolean {
  const target = e.composedPath()[0];
  if (!e.metaKey && !e.ctrlKey && target instanceof Element && target.closest(PASSTHROUGH)) return true;
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return [target, active].some((el) => el instanceof Element && (isEditable(el) || !!el.closest(TYPEAHEAD)));
}

type EditorBox = { isProseMirror: boolean; inColumn: boolean; bottom: number };

/**
 * Index of the composer among visible editors. bb's composer is a ProseMirror
 * editor, so it beats a terminal textarea. Then an editor in the column where
 * the user last worked wins, so side-by-side panes focus their own composer.
 * Then the lowest one: inline message editors sit above the thread composer.
 */
export function pickComposer(editors: EditorBox[]): number {
  let best = -1;
  editors.forEach((editor, i) => {
    if (best === -1 || beats(editor, editors[best]!)) best = i;
  });
  return best;
}

function beats(a: EditorBox, b: EditorBox): boolean {
  if (a.isProseMirror !== b.isProseMirror) return a.isProseMirror;
  if (a.inColumn !== b.inColumn) return a.inColumn;
  return a.bottom > b.bottom;
}

function visibleEditors(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("[contenteditable=true], textarea")].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  });
}

/** A plain DOM focus puts the caret at the start of a saved draft; continue typing at the end. */
function caretToEnd(editor: HTMLElement): void {
  if (editor instanceof HTMLTextAreaElement) {
    editor.setSelectionRange(editor.value.length, editor.value.length);
    return;
  }
  const sel = getSelection();
  sel?.selectAllChildren(editor);
  sel?.collapseToEnd();
}

function focusComposer(anchor: Element | null): void {
  const editors = visibleEditors();
  const a = anchor?.getBoundingClientRect();
  const x = a ? a.left + a.width / 2 : NaN;
  const i = pickComposer(
    editors.map((el) => {
      const r = el.getBoundingClientRect();
      return { isProseMirror: el.classList.contains("ProseMirror"), inColumn: x >= r.left && x <= r.right, bottom: r.bottom };
    }),
  );
  const editor = editors[i];
  if (!editor) return;
  editor.focus();
  caretToEnd(editor);
}

export type Keys = { apply(config: Config): void; dispose(): void };

/**
 * Install the key handler and hint stylesheet in this window. Keys stay off
 * until the first apply(), so a saved "off" setting holds while settings load.
 */
export function createKeys(): Keys {
  let config: Config = { ...parseSettings(undefined), enabled: false };
  const hints = createHints(() => config.chars);
  const listeners = new AbortController();
  const style = document.createElement("style");
  style.dataset.bbespokeKeys = "";
  document.head.appendChild(style);
  let lastG = 0;
  let lastPointer: Element | null = null;

  /** The composer goes with the focused element, else the last place clicked. */
  function composerAnchor(): Element | null {
    const active = document.activeElement;
    if (active && active !== document.body) return active;
    return lastPointer?.isConnected ? lastPointer : null;
  }

  function run(action: Action, repeat: boolean) {
    if (action.kind === "hints") {
      if (!repeat) hints.enter();
    } else if (action.kind === "composer") {
      focusComposer(composerAnchor());
    } else {
      scrollBy(action.command, config.scrollStep, repeat);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    // Any key, ours or native (PageDown, End...), ends a gg hold on the top.
    cancelPin();
    if (hints.active()) return hints.onKey(e);
    if (!config.enabled) return;
    const route = routeKey(e, lastG, isTyping(e), config.disabledKeys);
    lastG = route.lastG;
    if (!route.handled) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (route.action) run(route.action, e.repeat);
  }

  function onPointerDown(e: PointerEvent) {
    // Synthetic pointer events come from hint activation itself.
    if (!e.isTrusted) return;
    hints.exit();
    cancelPin();
    lastG = 0;
    lastPointer = e.target instanceof Element ? e.target : null;
    rememberScrollTarget(e.target);
  }

  function onWheel(e: WheelEvent) {
    if (e.isTrusted) cancelPin();
  }

  // Capture phase on window so bb's own shortcuts never see these keystrokes.
  const opts = { capture: true, signal: listeners.signal };
  window.addEventListener("keydown", onKeyDown, opts);
  document.addEventListener("pointerdown", onPointerDown, opts);
  window.addEventListener("wheel", onWheel, { ...opts, passive: true });
  // A pending `g` belongs to the place it was typed in.
  const reset = () => {
    cancelPin();
    lastG = 0;
  };
  window.addEventListener("blur", reset, opts);
  document.addEventListener("focusin", reset, opts);

  return {
    apply(next) {
      config = next;
      if (!config.enabled) {
        hints.exit();
        cancelPin();
        lastG = 0;
      }
      style.textContent = buildCss(config.theme, config.customCss, config.enabled);
    },
    dispose() {
      listeners.abort();
      cancelPin();
      hints.exit();
      style.remove();
    },
  };
}
