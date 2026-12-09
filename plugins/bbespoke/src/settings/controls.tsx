// Small controls for the settings page, drawn in settings.css: segmented
// buttons, a switch, picture tiles, a fold, sliders, and fields that save on
// commit.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { cx } from "../sidebar/hooks.ts";

export function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="bbespoke-set-field">
      <span className="bbespoke-set-label">{label}</span>
      {children}
      {note ? <span className="bbespoke-set-note">{note}</span> : null}
    </div>
  );
}

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

export function Segmented<T extends string>({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: T | null;
  choices: readonly Choice<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="bbespoke-set-seg">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          role="radio"
          aria-checked={choice.value === value}
          title={choice.title}
          className={cx(choice.value === value && "is-on")}
          onClick={() => onChange(choice.value)}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

/** Picture tiles: each choice shows what it looks like, with its name under it. */
export function Tiles<T extends string>({
  label,
  value,
  choices,
  onChange,
  wide = false,
}: {
  label: string;
  value: T;
  choices: readonly (Choice<T> & { picture: ReactNode })[];
  onChange: (value: T) => void;
  wide?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="bbespoke-set-tiles">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          role="radio"
          aria-checked={choice.value === value}
          className={cx("bbespoke-set-tile", wide && "is-wide", choice.value === value && "is-on")}
          onClick={() => onChange(choice.value)}
        >
          {choice.picture}
          <span>{choice.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cx("bbespoke-set-switch", on && "is-on")}
      onClick={() => onChange(!on)}
    />
  );
}

export function Fold({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-expanded={open} className="bbespoke-set-fold" onClick={onToggle}>
      <LucideIcon name={open ? "chevron-down" : "chevron-right"} className="size-3" />
      {label}
    </button>
  );
}

/** A text field that saves when you leave it or press Enter (not on each letter). */
export function CommitText({
  label,
  value,
  onCommit,
  multiline = false,
  className,
}: {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  multiline?: boolean;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };
  const shared = {
    "aria-label": label,
    value: draft,
    spellCheck: false,
    className: cx("bbespoke-set-input", className),
    onBlur: commit,
  };
  if (multiline) return <textarea {...shared} rows={3} onChange={(e) => setDraft(e.target.value)} />;
  return (
    <input
      {...shared}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}

const RANGE_SAVE_MS = 300;

/** A slider that shows its value as you drag and saves once you stop. */
/**
 * A dragged value shown at once and saved after a short pause. A save still
 * waiting when the control goes away (the tab changed) happens at once.
 */
function useDraftCommit(value: number, onCommit: (value: number) => void): [number, (next: number) => void] {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => setDraft(value), [value]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      pending.current?.();
    },
    [],
  );
  const change = (next: number) => {
    setDraft(next);
    clearTimeout(timer.current);
    const save = () => {
      pending.current = null;
      onCommit(next);
    };
    pending.current = save;
    timer.current = setTimeout(save, RANGE_SAVE_MS);
  };
  return [draft, change];
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onCommit: (value: number) => void;
}) {
  const [draft, change] = useDraftCommit(value, onCommit);
  return (
    <div className="bbespoke-set-slider">
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(e) => change(Number(e.target.value))}
      />
      <span className="bbespoke-set-value">
        {draft} {unit}
      </span>
    </div>
  );
}

function tickClass(index: number, last: number, draft: number): string {
  return cx(index === 0 && "is-first", index === last && "is-last", index === draft && "is-on");
}

/**
 * A field whose slider moves over fixed steps: the label with the step in
 * words, the slider, short labels under some steps, and a note that follows
 * the step while it is dragged.
 */
export function StepField<T extends string>({
  label,
  steps,
  value,
  describe,
  ticks,
  note,
  onCommit,
}: {
  label: string;
  steps: readonly T[];
  value: T;
  describe: (step: T) => string;
  ticks: Partial<Record<T, string>>;
  note: (step: T) => ReactNode;
  onCommit: (step: T) => void;
}) {
  const last = steps.length - 1;
  const [draft, change] = useDraftCommit(Math.max(0, steps.indexOf(value)), (index) => onCommit(steps[index]));
  const step = steps[draft];
  const percent = (index: number) => `${(index / last) * 100}%`;
  return (
    <div className="bbespoke-set-field">
      <div className="bbespoke-set-step-head">
        <span className="bbespoke-set-label">{label}</span>
        <span className="bbespoke-set-step-value">{describe(step)}</span>
      </div>
      <div className="bbespoke-set-steps" data-end={draft === last ? "" : undefined}>
        <input
          type="range"
          aria-label={label}
          aria-valuetext={describe(step)}
          min={0}
          max={last}
          step={1}
          value={draft}
          style={{ "--bbespoke-set-fill-to": percent(draft) } as CSSProperties}
          onChange={(e) => change(Number(e.target.value))}
        />
        <div className="bbespoke-set-ticks" aria-hidden>
          {steps.map((item, index) =>
            ticks[item] ? (
              <span key={item} className={tickClass(index, last, draft)} style={{ left: percent(index) }}>
                {ticks[item]}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <span className="bbespoke-set-note">{note(step)}</span>
    </div>
  );
}

/** Two columns: the controls, and a sample of what they change. */
export function Split({ controls, sample }: { controls: ReactNode; sample: ReactNode }) {
  return (
    <div className="bbespoke-set-split">
      <div className="bbespoke-set-controls">{controls}</div>
      <div className="bbespoke-set-sample">
        <span className="bbespoke-set-label">Looks like</span>
        {sample}
      </div>
    </div>
  );
}
