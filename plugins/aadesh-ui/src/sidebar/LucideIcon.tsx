import { LUCIDE, type LucideName } from "./lucide-icons.ts";

interface LucideIconProps {
  name: LucideName;
  className?: string;
  strokeWidth?: number;
  "aria-label"?: string;
}

/**
 * One Lucide icon. The markup is a fixed constant from lucide-icons.ts, never
 * user input, so writing it as inner HTML is safe.
 */
export function LucideIcon({ name, className, strokeWidth = 1.75, "aria-label": label }: LucideIconProps) {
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
      dangerouslySetInnerHTML={{ __html: LUCIDE[name] }}
    />
  );
}
