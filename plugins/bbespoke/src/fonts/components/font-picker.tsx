// The family field of a Fonts role: a combobox over the theme default, the
// generic CSS families, the installed families, and any name typed in.
import { useId, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { keepOpenOnScrollbar } from "./popover-dismiss.ts";
import {
  GENERIC_FAMILIES,
  familyCss,
  searchFamilies,
  type FontCatalog,
  type FontFamilyKind,
  type RoleId,
} from "../domain.ts";

interface FontPickerProps {
  role: RoleId;
  value: string | null;
  familyKind: FontFamilyKind;
  catalog: FontCatalog | null;
  onChange(value: string | null, familyKind: FontFamilyKind): void;
}

interface PickerOption {
  family: string;
  familyKind: FontFamilyKind;
  styles: string[];
  manual?: boolean;
}

/** Results shown at most, across the generic and installed groups. */
const FAMILY_RESULT_LIMIT = 50;

/**
 * The list for a query: the theme default first, then generic and installed
 * families (one shared cap), then the typed name itself when nothing matches
 * it exactly.
 */
function pickerOptions(query: string, catalog: FontCatalog | null) {
  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLocaleLowerCase();
  const rankedGenericFamilies = searchFamilies(
    GENERIC_FAMILIES.map((family) => ({ family, styles: [] })),
    query,
    GENERIC_FAMILIES.length,
  );
  const rankedInstalledFamilies = searchFamilies(catalog?.families ?? [], query);
  const hasExactMatch = [...rankedGenericFamilies, ...rankedInstalledFamilies]
    .some(({ family }) => family.toLocaleLowerCase() === normalizedQuery);
  const offerManual = Boolean(trimmedQuery) && !hasExactMatch;
  const familyResultLimit = offerManual ? FAMILY_RESULT_LIMIT - 1 : FAMILY_RESULT_LIMIT;
  const genericOptions: PickerOption[] = rankedGenericFamilies
    .slice(0, familyResultLimit)
    .map(({ family }) => ({ family, familyKind: "generic", styles: [] }));
  const installedOptions: PickerOption[] = rankedInstalledFamilies
    .slice(0, familyResultLimit - genericOptions.length)
    .map(({ family, styles }) => ({ family, familyKind: "named", styles }));
  const options: PickerOption[] = [
    { family: "", familyKind: "named", styles: [] },
    ...genericOptions,
    ...installedOptions,
    ...(offerManual ? [{ family: trimmedQuery, familyKind: "named" as const, styles: [], manual: true }] : []),
  ];
  return { trimmedQuery, genericOptions, installedOptions, options };
}

/** The small grey note under an option's name. */
function OptionNote({ option }: { option: PickerOption }) {
  if (option.manual) return <small>Manual family name</small>;
  if (option.familyKind === "generic") return <small>Portable CSS family</small>;
  if (!option.family || option.styles.length === 0) return null;
  return <small>{option.styles.length} {option.styles.length === 1 ? "style" : "styles"}</small>;
}

/** The line under the field: what the chosen family is, or how to choose one. */
function familyNote(value: string | null, familyKind: FontFamilyKind, catalog: FontCatalog | null) {
  if (!value) return { className: "fonts-picker-hint", text: "Search installed fonts or type any family name" };
  if (familyKind === "generic") return { className: "fonts-picker-hint", text: "Generic family" };
  if (!catalog) return { className: "fonts-picker-hint", text: "Manual family" };
  const installed = catalog.families.some(({ family }) => family.toLocaleLowerCase() === value.toLocaleLowerCase());
  return installed
    ? { className: "fonts-available", text: "Installed" }
    : { className: "fonts-unavailable", text: "Not currently available" };
}

export function SelectChevron({ open }: { open: boolean }) {
  return (
    <svg className="fonts-chevron" viewBox="0 0 16 16" aria-hidden="true" data-open={open}>
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

export function FontPicker({ role, value, familyKind, catalog, onChange }: FontPickerProps) {
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const { trimmedQuery, genericOptions, installedOptions, options } = pickerOptions(query, catalog);
  const note = familyNote(value, familyKind, catalog);

  const select = (option: PickerOption) => {
    onChange(option.family || null, option.familyKind);
    setQuery("");
    setOpen(false);
  };

  const renderOption = (option: PickerOption, index: number) => {
    const selected = option.family
      ? option.family === value && option.familyKind === familyKind
      : value === null;
    return (
      <div
        id={`${id}-option-${index}`}
        key={`${option.manual ? "manual:" : `${option.familyKind}:`}${option.family || "theme"}`}
        role="option"
        aria-selected={selected}
        className="fonts-option"
        data-active={index === activeIndex}
        onPointerMove={() => setActiveIndex(index)}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => select(option)}
      >
        <span>
          <span style={option.family ? { fontFamily: familyCss(role, option.family, option.familyKind) } : undefined}>
            {option.manual ? `Use “${option.family}”` : option.family || "Theme default"}
          </span>
          <OptionNote option={option} />
        </span>
        {selected && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3 3 7-7" /></svg>}
      </div>
    );
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="fonts-picker" ref={picker} onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        // A scrollbar press blurs the input without focusing anything; leave those to
        // the dismissable layer so dragging the list's scrollbar keeps it open.
        if (!next) return;
        if (event.currentTarget.contains(next) || list.current?.contains(next)) return;
        setOpen(false);
      }}>
        <label htmlFor={`${id}-input`} className="fonts-field-label">Font family</label>
        <Popover.Anchor asChild>
          <div className="fonts-combobox">
            <input
              id={`${id}-input`}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={open ? `${id}-listbox` : undefined}
              aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
              placeholder="Search installed fonts or enter a family name"
              value={open ? query : value ?? "Theme default"}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
                setOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setOpen(true);
                  setActiveIndex((current) => Math.min(options.length - 1, current + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveIndex((current) => Math.max(0, current - 1));
                } else if (event.key === "Enter" && open) {
                  event.preventDefault();
                  const index = activeIndex === 0 && trimmedQuery ? 1 : activeIndex;
                  select(options[index] ?? options[0]!);
                } else if (event.key === "Escape") {
                  setOpen(false);
                  setQuery("");
                }
              }}
            />
            <button type="button" className="fonts-combobox-toggle" aria-label="Toggle font list" onClick={() => setOpen((current) => !current)}>
              <SelectChevron open={open} />
            </button>
          </div>
        </Popover.Anchor>

        <div className="fonts-picker-meta">
          <span className={note.className}>{note.text}</span>
        </div>
      </div>

      <Popover.Portal>
        <Popover.Content
          ref={list}
          className="fonts-options"
          id={`${id}-listbox`}
          role="listbox"
          align="start"
          sideOffset={4}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onPointerDownOutside={keepOpenOnScrollbar}
          onInteractOutside={(event) => {
            // The combobox is an anchor, not a trigger, so Radix would otherwise
            // dismiss the list on the same click that opens it.
            if (picker.current?.contains(event.target as Node)) event.preventDefault();
          }}
        >
          {renderOption(options[0]!, 0)}
          {genericOptions.length > 0 && (
            <div role="group" aria-labelledby={`${id}-generic-label`}>
              <div className="fonts-option-group" id={`${id}-generic-label`}>Generic families</div>
              {genericOptions.map((option, offset) => renderOption(option, offset + 1))}
            </div>
          )}
          {installedOptions.length > 0 && (
            <div role="group" aria-labelledby={`${id}-installed-label`}>
              <div className="fonts-option-group" id={`${id}-installed-label`}>Installed on this device</div>
              {installedOptions.map((option, offset) => renderOption(option, offset + 1 + genericOptions.length))}
            </div>
          )}
          {options.at(-1)?.manual && renderOption(options.at(-1)!, options.length - 1)}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
