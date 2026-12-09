// One typography role (Interface, Code, or Serif) in the Fonts editor: its
// family, weight, style, and numbers, each inheriting from the theme until
// set, with a specimen in the chosen type.
import { useEffect, useState, type CSSProperties } from "react";
import { clamp } from "../../values.ts";
import {
  DEFAULT_CONFIG,
  NUMBER_BOUNDS,
  ROOT_FONT_TOKENS,
  familyCss,
  type FontCatalog,
  type FontStyle,
  type RoleConfig,
  snapToStep,
  type RoleId,
} from "../domain.ts";
import type { ResolvedTypography } from "../client-typography.ts";
import { FontPicker } from "./font-picker.tsx";
import { PreviewSelect, type PreviewOption } from "./preview-select.tsx";
import { Button } from "./ui/button.tsx";

const roleCopy = {
  interface: {
    title: "Interface",
    description: "Navigation, controls, messages, and everyday reading.",
    sample: "Make every word feel at home.",
  },
  code: {
    title: "Code",
    description: "Diffs, snippets, paths, previews, and terminal-style text.",
    sample: "const clarity = typography * restraint;",
  },
  serif: {
    title: "Serif",
    description: "Long-form and intentionally serif prose.",
    sample: "Good tools should feel quiet and precise.",
  },
} as const;

/** The size a role starts from when the theme's own size cannot be read. */
const FALLBACK_SIZES: Record<RoleId, number> = { interface: 14, code: 13, serif: 16 };

const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const WEIGHT_NAMES: Partial<Record<number, string>> = { 400: "Regular", 500: "Medium", 600: "Semibold", 700: "Bold" };

function bounds(key: keyof typeof NUMBER_BOUNDS) {
  const [minimum, maximum, step] = NUMBER_BOUNDS[key];
  return { minimum, maximum, step };
}

interface RoleSettingsProps {
  role: RoleId;
  config: RoleConfig;
  resolved: ResolvedTypography | null;
  catalog: FontCatalog | null;
  advancedSupported: boolean;
  onChange(config: RoleConfig): void;
}

interface NumberControlProps {
  label: string;
  value: number | null;
  resolved: string;
  minimum: number;
  maximum: number;
  step: number;
  unit: string;
  fallback: number;
  disabled?: boolean;
  onChange(value: number | null): void;
}

function NumberControl({ label, value, resolved, minimum, maximum, step, unit, fallback, disabled = false, onChange }: NumberControlProps) {
  const enabled = value !== null;
  const activeValue = value ?? clamp(snapToStep(Number.parseFloat(resolved) || fallback, step), minimum, maximum);
  const [inputValue, setInputValue] = useState(String(activeValue));

  useEffect(() => {
    setInputValue(String(activeValue));
  }, [activeValue]);

  const commit = () => {
    const parsed = Number(inputValue);
    if (inputValue.trim() && Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum) {
      const snapped = clamp(snapToStep(parsed, step), minimum, maximum);
      onChange(snapped);
      setInputValue(String(snapped));
    } else {
      setInputValue(String(activeValue));
    }
  };
  return (
    <div className="fonts-control">
      <div className="fonts-control-heading">
        <label>
          <input type="checkbox" checked={enabled} disabled={disabled} onChange={(event) => onChange(event.target.checked ? activeValue : null)} />
          <span>{label}</span>
        </label>
        {!enabled && <span>Theme · {resolved || "inherited"}</span>}
      </div>
      <span className="fonts-number-input" data-disabled={!enabled}>
        <input
          aria-label={`${label} value`}
          type="number"
          min={minimum}
          max={maximum}
          step={step}
          value={inputValue}
          disabled={!enabled || disabled}
          onChange={(event) => setInputValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        <span>{unit}</span>
      </span>
    </div>
  );
}

function previewStyle(role: RoleId, config: RoleConfig, resolved: ResolvedTypography | null): CSSProperties {
  const family = config.family
    ? familyCss(role, config.family, config.familyKind)
    : resolved?.family ?? `var(${ROOT_FONT_TOKENS[role]})`;
  return {
    fontFamily: family,
    fontSize: config.size === null ? resolved?.size : `${config.size}px`,
    fontWeight: config.weight ?? resolved?.weight,
    fontStyle: (config.style ?? resolved?.style) as CSSProperties["fontStyle"],
    lineHeight: config.lineHeight ?? resolved?.lineHeight,
    letterSpacing: config.letterSpacing === null ? resolved?.letterSpacing : `${config.letterSpacing}em`,
  };
}

function weightOptions(resolved: ResolvedTypography | null): PreviewOption[] {
  return [
    { value: "", label: `Theme default · ${resolved?.weight ?? "inherited"}`, style: { fontWeight: resolved?.weight ?? 400 } },
    ...WEIGHTS.map((weight) => ({
      value: String(weight),
      label: WEIGHT_NAMES[weight] ? `${weight} ${WEIGHT_NAMES[weight]}` : String(weight),
      style: { fontWeight: weight },
    })),
  ];
}

function styleOptions(resolved: ResolvedTypography | null): PreviewOption[] {
  return [
    { value: "", label: `Theme default · ${resolved?.style ?? "inherited"}`, style: { fontStyle: (resolved?.style ?? "normal") as CSSProperties["fontStyle"] } },
    { value: "normal", label: "Normal", style: { fontStyle: "normal" } },
    { value: "italic", label: "Italic", style: { fontStyle: "italic" } },
    { value: "oblique", label: "Oblique", style: { fontStyle: "oblique" } },
  ];
}

export function RoleSettings({ role, config, resolved, catalog, advancedSupported, onChange }: RoleSettingsProps) {
  const copy = roleCopy[role];
  const patch = (value: Partial<RoleConfig>) => onChange({ ...config, ...value });
  const hasOverrides = Object.entries(config).some(([key, value]) => key !== "familyKind" && value !== null);
  // Without bb's type scale, the Interface role keeps only family and style.
  const scaleLocked = role === "interface" && !advancedSupported;
  return (
    <section className="fonts-role" aria-labelledby={`fonts-${role}-title`}>
      <div className="fonts-role-heading">
        <div>
          <h3 id={`fonts-${role}-title`}>{copy.title}</h3>
          <p>{copy.description}</p>
        </div>
        <Button type="button" size="small" variant="quiet" disabled={!hasOverrides} onClick={() => onChange({ ...DEFAULT_CONFIG.roles[role] })}>Reset role</Button>
      </div>

      <div className="fonts-controls" role="group" aria-label={`${copy.title} typography controls`}>
        {scaleLocked && (
          <p className="fonts-compatibility">This BB version does not expose the expected typography scale. Family and style remain available; scale controls are disabled.</p>
        )}
        <FontPicker role={role} value={config.family} familyKind={config.familyKind} catalog={catalog} onChange={(family, familyKind) => patch({ family, familyKind })} />
        <div className="fonts-control fonts-control--select">
          <label>Weight</label>
          <PreviewSelect label={`${copy.title} weight`} value={config.weight === null ? "" : String(config.weight)} options={weightOptions(resolved)} disabled={scaleLocked} onChange={(value) => patch({ weight: value ? Number(value) : null })} />
        </div>
        <div className="fonts-control fonts-control--select">
          <label>Style</label>
          <PreviewSelect label={`${copy.title} style`} value={config.style ?? ""} options={styleOptions(resolved)} onChange={(value) => patch({ style: (value || null) as FontStyle | null })} />
        </div>
        <NumberControl label="Font size" value={config.size} resolved={resolved?.size ?? ""} {...bounds("size")} unit="px" fallback={FALLBACK_SIZES[role]} disabled={scaleLocked} onChange={(size) => patch({ size })} />
        <NumberControl label="Line height" value={config.lineHeight} resolved={resolved?.lineHeight ?? ""} {...bounds("lineHeight")} unit="×" fallback={1.5} disabled={scaleLocked} onChange={(lineHeight) => patch({ lineHeight })} />
        <NumberControl label="Letter spacing" value={config.letterSpacing} resolved={resolved?.letterSpacing ?? ""} {...bounds("letterSpacing")} unit="em" fallback={0} disabled={scaleLocked} onChange={(letterSpacing) => patch({ letterSpacing })} />
      </div>

      <div className="fonts-specimen" role="group" aria-label={`${copy.title} preview`}>
        <span>{copy.title} specimen</span>
        {role === "code"
          ? <code style={previewStyle(role, config, resolved)}>{copy.sample}</code>
          : <p style={previewStyle(role, config, resolved)}>{copy.sample}</p>}
      </div>
    </section>
  );
}
