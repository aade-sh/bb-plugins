// Moving a folder by its grip. The grip takes the place of the folder's letters
// while the pointer is on its heading. During a drag the folder folds to its
// heading, a copy of the heading follows the pointer, and the other folders
// slide out of the way; the drop saves the new custom order. ArrowUp and
// ArrowDown on a focused grip move the folder one place. folder-drag.ts has
// the rules; sidebar.css draws the slot and the copy.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { moveId, sameOrder, slotAt, stepId } from "./folder-drag.ts";
import { portalScopeProps } from "./portal-scope.ts";
import { LucideIcon } from "./LucideIcon.tsx";

/** The pointer must move this far before a press on the grip becomes a drag. */
const START_PX = 4;
const SLIDE_MS = 160;

interface Press {
  id: string;
  pointerId: number;
  startY: number;
}

export interface FolderDragState {
  id: string;
  order: string[];
  /** Where the pointer holds the heading, from the heading's top left corner. */
  holdX: number;
  holdY: number;
  width: number;
}

export interface GripHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

interface Point {
  clientX: number;
  clientY: number;
}

function folderElements(list: HTMLElement | null): HTMLElement[] {
  return list ? [...list.querySelectorAll<HTMLElement>("[data-bbespoke-folder-id]")] : [];
}

function idOf(element: HTMLElement): string {
  return element.dataset.bbespokeFolderId ?? "";
}

/** The middle of each folder but the dragged one, top to bottom. */
function otherMiddles(list: HTMLElement | null, draggedId: string): number[] {
  return folderElements(list)
    .filter((element) => idOf(element) !== draggedId)
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
}

function placeGhost(ghost: HTMLElement | null, at: Point, drag: FolderDragState) {
  if (ghost) ghost.style.transform = `translate(${at.clientX - drag.holdX}px, ${at.clientY - drag.holdY}px)`;
}

/** The step a key asks for: up, down, or none. */
function keyStep(key: string): -1 | 1 | null {
  if (key === "ArrowUp") return -1;
  return key === "ArrowDown" ? 1 : null;
}

/**
 * The drag of one folder at a time. `shown` is the folders in the list, in
 * order; `onDrop` gets the new order when it changed. The pointer is followed
 * on the window, not by pointer capture: the grip's folder moves in the page
 * during the drag, and a moved element can lose its capture.
 */
export function useFolderDrag(listRef: RefObject<HTMLElement | null>, shown: readonly string[], onDrop: (order: string[]) => void) {
  const [drag, setDrag] = useState<FolderDragState | null>(null);
  const dragRef = useRef<FolderDragState | null>(null);
  const press = useRef<Press | null>(null);
  const pointer = useRef<Point>({ clientX: 0, clientY: 0 });
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const stopListening = useRef<() => void>(() => {});
  const latest = useRef({ shown, onDrop });
  latest.current = { shown, onDrop };
  const rememberPlaces = useSlide(listRef);
  const refocus = useRef<string | null>(null);

  // A folder moved by the keyboard keeps its grip's focus, even when the move
  // takes its element out of the page for a moment.
  useLayoutEffect(() => {
    const id = refocus.current;
    refocus.current = null;
    const section = id === null ? undefined : folderElements(listRef.current).find((element) => idOf(element) === id);
    section?.querySelector<HTMLElement>("[data-bbespoke-folder-grip]")?.focus();
  });

  const update = useCallback(
    (next: FolderDragState | null) => {
      rememberPlaces();
      dragRef.current = next;
      setDrag(next);
    },
    [rememberPlaces],
  );

  const finish = useCallback(
    (drop: boolean) => {
      stopListening.current();
      press.current = null;
      const current = dragRef.current;
      if (!current) return;
      update(null);
      if (drop && !sameOrder(current.order, latest.current.shown)) latest.current.onDrop(current.order);
    },
    [update],
  );

  useEffect(() => () => stopListening.current(), []);

  useEffect(() => {
    if (!drag) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") finish(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drag !== null, finish]);

  const begin = (id: string, at: Point) => {
    const section = folderElements(listRef.current).find((element) => idOf(element) === id);
    if (!section) return;
    const heading = (section.querySelector("h2") ?? section).getBoundingClientRect();
    pointer.current = at;
    update({
      id,
      order: [...latest.current.shown],
      holdX: at.clientX - heading.left,
      holdY: at.clientY - heading.top,
      width: section.getBoundingClientRect().width,
    });
  };

  const follow = (at: Point) => {
    const current = dragRef.current;
    if (!current) return;
    pointer.current = { clientX: at.clientX, clientY: at.clientY };
    placeGhost(ghostRef.current, at, current);
    const order = moveId(current.order, current.id, slotAt(otherMiddles(listRef.current, current.id), at.clientY));
    if (!sameOrder(order, current.order)) update({ ...current, order });
  };

  const onMove = (event: globalThis.PointerEvent) => {
    const pressed = press.current;
    if (!pressed || pressed.pointerId !== event.pointerId) return;
    if (!dragRef.current && Math.abs(event.clientY - pressed.startY) < START_PX) return;
    if (!dragRef.current) begin(pressed.id, event);
    follow(event);
  };

  const listen = () => {
    stopListening.current();
    const up = () => finish(true);
    const cancel = () => finish(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    stopListening.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      stopListening.current = () => {};
    };
  };

  const gripProps = (id: string): GripHandlers => ({
    onPointerDown: (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      press.current = { id, pointerId: event.pointerId, startY: event.clientY };
      listen();
    },
    onKeyDown: (event) => {
      const step = keyStep(event.key);
      if (step === null || dragRef.current) return;
      event.preventDefault();
      const order = stepId(latest.current.shown, id, step);
      if (sameOrder(order, latest.current.shown)) return;
      refocus.current = id;
      latest.current.onDrop(order);
    },
  });

  /** Puts the copy of the heading under the pointer as soon as it mounts. */
  const ghost = useCallback((element: HTMLDivElement | null) => {
    ghostRef.current = element;
    if (element && dragRef.current) placeGhost(element, pointer.current, dragRef.current);
  }, []);

  return { drag, gripProps, ghost };
}

/**
 * Slides folders from where they were to where they are after a change of
 * order. Call the returned function just before the change; the next layout
 * moves each folder from its old place to its new one.
 */
function useSlide(listRef: RefObject<HTMLElement | null>) {
  const before = useRef<Map<string, number> | null>(null);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const element of folderElements(listRef.current)) slide(element, from.get(idOf(element)));
  });
  return useCallback(() => {
    before.current = new Map(folderElements(listRef.current).map((element) => [idOf(element), element.getBoundingClientRect().top]));
  }, [listRef]);
}

function slide(element: HTMLElement, fromTop: number | undefined) {
  for (const animation of element.getAnimations()) animation.cancel();
  if (fromTop === undefined) return;
  const delta = fromTop - element.getBoundingClientRect().top;
  if (Math.abs(delta) < 0.5) return;
  element.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], {
    duration: SLIDE_MS,
    easing: "cubic-bezier(0, 0, 0.58, 1)",
  });
}

/** The grip button, over the folder's letters in the heading. */
export function FolderGrip({ name, handlers }: { name: string; handlers: GripHandlers }) {
  return (
    <button
      type="button"
      data-bbespoke-folder-grip=""
      aria-label={`Move ${name}. Drag, or press the up and down arrow keys.`}
      className="absolute inset-0 inline-flex touch-none items-center justify-center rounded-[4px] text-muted-foreground opacity-0 outline-none transition-opacity duration-150 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-sidebar-ring group-hover/heading:opacity-100"
      {...handlers}
    >
      <LucideIcon name="grip-vertical" className="size-3" />
    </button>
  );
}

/** The copy of the dragged folder's heading that follows the pointer. */
export function FolderGhost({
  drag,
  ghostRef,
  style,
  children,
}: {
  drag: FolderDragState;
  ghostRef: (element: HTMLDivElement | null) => void;
  style: CSSProperties;
  children: ReactNode;
}) {
  return createPortal(
    <div ref={ghostRef} {...portalScopeProps()} data-bbespoke-folder-ghost="" aria-hidden style={{ ...style, width: drag.width }}>
      {children}
    </div>,
    document.body,
  );
}
