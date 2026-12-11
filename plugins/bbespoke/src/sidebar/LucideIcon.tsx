// Stroked 24x24 icons: Lucide's (lucide-icons.ts) and the machine icons
// drawn in the same style (machine-icons.ts).
import { LUCIDE, type LucideName } from "./lucide-icons.ts";
import { MACHINE_ICONS, type MachineIconName } from "./machine-icons.ts";

interface IconProps {
  className?: string;
  strokeWidth?: number;
  "aria-label"?: string;
}

/** One Lucide icon, from lucide-icons.ts. */
export function LucideIcon({ name, ...props }: IconProps & { name: LucideName }) {
  return <StrokeIcon markup={LUCIDE[name]} {...props} />;
}

/** One machine icon, from machine-icons.ts. */
export function MachineIcon({ name, ...props }: IconProps & { name: MachineIconName }) {
  return <StrokeIcon markup={MACHINE_ICONS[name]} {...props} />;
}

export function SubSessionArrow({ className }: { className?: string }) {
  return (
    <StrokeIcon
      className={className}
      markup='<path d="m15 10 5 5-5 5" /> <path d="M4 5c.7 5.6 4.2 10 10 10h6" />'
    />
  );
}

/**
 * A 24x24 stroked icon in Lucide's style. Callers pass fixed constants from
 * lucide-icons.ts or machine-icons.ts, never user input, so writing the markup
 * as inner HTML is safe.
 */
function StrokeIcon({ markup, className, strokeWidth = 1.75, "aria-label": label }: IconProps & { markup: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
