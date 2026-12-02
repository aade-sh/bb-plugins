import type { ChangeEvent, KeyboardEvent } from "react";
import { LucideIcon } from "./LucideIcon.tsx";
import { cx } from "./hooks.ts";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Filters the list as you type. Escape clears it. */
export function SearchInput({ value, onChange, className }: SearchInputProps) {
  const onInput = (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value);
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && value !== "") {
      event.preventDefault();
      onChange("");
    }
  };
  return (
    <label
      className={cx(
        "flex min-w-0 items-center gap-2 rounded-[4px] text-[length:var(--aade-title)] text-muted-foreground transition-colors focus-within:bg-sidebar-accent/60 hover:bg-sidebar-accent/40",
        className,
      )}
    >
      <LucideIcon name="search" className="size-4 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={onInput}
        onKeyDown={onKeyDown}
        placeholder="Search"
        aria-label="Search threads"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
      />
      {value !== "" ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-muted-foreground hover:text-foreground"
        >
          <LucideIcon name="x" className="size-3.5" />
        </button>
      ) : null}
    </label>
  );
}

/** The list's own search row, used only when the top bar is not on screen. Stays put while the list scrolls. */
export function ListSearchRow({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div data-aade-list-search="" className="sticky top-0 z-10 bg-sidebar pb-1.5 pt-1">
      <SearchInput value={value} onChange={onChange} className="h-8 px-2.5" />
    </div>
  );
}
