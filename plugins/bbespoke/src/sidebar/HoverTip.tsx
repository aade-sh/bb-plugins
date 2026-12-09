// A tooltip that shows soon after the pointer rests on its target, drawn like
// bb's own (sidebar.css [data-bbespoke-tip]). The browser's title tooltip waits
// about a second; bb's tooltip component is not open to plugins.
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { portalScopeProps } from "./portal-scope.ts";
import { placeTip, type Placement } from "./tip-place.ts";

const SHOW_DELAY_MS = 120;

function Tip({ target, text }: { target: DOMRect; text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<Placement | null>(null);
  useLayoutEffect(() => {
    const tip = ref.current;
    if (tip) setPlace(placeTip(target, { width: tip.offsetWidth, height: tip.offsetHeight }, window.innerWidth));
  }, [target, text]);
  return createPortal(
    <span
      ref={ref}
      {...portalScopeProps()}
      data-bbespoke-tip=""
      role="tooltip"
      style={place ? { left: place.left, top: place.top } : { left: 0, top: 0, visibility: "hidden" }}
    >
      {text}
    </span>,
    document.body,
  );
}

export function HoverTip({
  text,
  children,
  ...rest
}: { text: string; children: ReactNode } & Omit<HTMLAttributes<HTMLSpanElement>, "title">) {
  const [target, setTarget] = useState<DOMRect | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (event: PointerEvent<HTMLSpanElement>) => {
    const element = event.currentTarget;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTarget(element.getBoundingClientRect()), SHOW_DELAY_MS);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setTarget(null);
  };
  return (
    <span {...rest} aria-label={text} onPointerEnter={show} onPointerLeave={hide} onPointerDown={hide}>
      {children}
      {target ? <Tip target={target} text={text} /> : null}
    </span>
  );
}
