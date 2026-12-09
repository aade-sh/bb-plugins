// Preview tab: the width, top space, and centring of Markdown file previews.
// The sample is a small page whose text column follows the values.
import { previewLayout, TOP_SPACE_RANGE, WIDTH_RANGE, type PreviewLayout } from "../preview/layout.ts";
import { Field, Slider, Split, Switch } from "./controls.tsx";
import type { PluginSettings } from "./use-plugin-settings.ts";

const TOP_SPACE_STEP = 4;
/** The sample page is 200 characters wide at most, drawn 0.9px each. */
const PX_PER_CHAR = 0.9;
const SAMPLE_WIDTH = 200 * PX_PER_CHAR + 16;
const SAMPLE_LINES = ["60%", "100%", "100%", "86%", "100%", "64%"];

export function PreviewTab({ settings }: { settings: PluginSettings }) {
  const layout = previewLayout(settings.values);
  const controls = (
    <>
      <Field label="Width" note="Markdown file previews, in characters.">
        <Slider
          label="Width"
          value={layout.width}
          min={WIDTH_RANGE.min}
          max={WIDTH_RANGE.max}
          unit="chars"
          onCommit={(width) => settings.set("previewWidth", width)}
        />
      </Field>
      <Field label="Top space" note="Space above the text.">
        <Slider
          label="Top space"
          value={layout.topSpace}
          min={TOP_SPACE_RANGE.min}
          max={TOP_SPACE_RANGE.max}
          step={TOP_SPACE_STEP}
          unit="px"
          onCommit={(top) => settings.set("previewTopSpace", top)}
        />
      </Field>
      <Field label="Center">
        <Switch label="Center previews" on={layout.centered} onChange={(on) => settings.set("previewCentered", on)} />
      </Field>
    </>
  );
  return <Split controls={controls} sample={<PreviewSample layout={layout} />} />;
}

function PreviewSample({ layout }: { layout: PreviewLayout }) {
  const width = layout.width * PX_PER_CHAR;
  const left = layout.centered ? (SAMPLE_WIDTH - width) / 2 : 8;
  return (
    <div className="bbespoke-set-page" style={{ width: SAMPLE_WIDTH }}>
      <div className="bbespoke-set-page-column" style={{ width, marginLeft: left, marginTop: 8 + layout.topSpace / 4 }}>
        {SAMPLE_LINES.map((lineWidth, index) => (
          <i key={index} style={{ width: lineWidth }} />
        ))}
      </div>
    </div>
  );
}
