// Keys tab: Vim keys on or off, keycaps to leave single keys to bb, the hint
// style, and (folded) hint letters, scroll step, and custom CSS. The sample
// draws hint labels with the overlay's own look (keys/style.ts).
import { useState } from "react";
import { MAX_SCROLL_STEP, NORMAL_KEYS, THEMES, parseChars, parseSettings, type Theme } from "../keys/config.ts";
import { hintSampleCss } from "../keys/style.ts";
import { cx } from "../sidebar/hooks.ts";
import { CommitText, Field, Fold, Split, Switch, Tiles } from "./controls.tsx";
import { choiceLabel, toggleDisabledKey } from "./model.ts";
import type { PluginSettings } from "./use-plugin-settings.ts";

const SAMPLE_BUTTONS = ["New thread", "Search", "Settings", "Archive"];

/** A hint label as it looks right after f, before any letter is typed. */
function Hint({ theme, label }: { theme: Theme; label: string }) {
  return (
    <span data-bbespoke-hint-sample={theme}>
      <span className="bbespoke-keys-hint">{label}</span>
    </span>
  );
}

export function KeysTab({ settings }: { settings: PluginSettings }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { values, set } = settings;
  const config = parseSettings(values);
  const controls = (
    <>
      <style>{hintSampleCss()}</style>
      <Field label="Vim keys" note="f hints, j/k scroll, gg/G top and bottom, i for the message box.">
        <Switch label="Vim keys" on={config.enabled} onChange={(on) => set("vimKeys", on)} />
      </Field>
      <Field label="Keys" note="Click a key to leave it to bb.">
        <div className="bbespoke-set-caps">
          {NORMAL_KEYS.map((key) => {
            const off = config.disabledKeys.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={!off}
                title={off ? "Left to bb" : "Used by Vim keys"}
                className={cx("bbespoke-set-cap", off && "is-off")}
                onClick={() => set("disabledKeys", toggleDisabledKey(config.disabledKeys, key))}
              >
                {key}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="Hints">
        <Tiles
          label="Hint style"
          value={config.theme}
          onChange={(theme) => set("theme", theme)}
          choices={THEMES.map((theme) => ({ value: theme, label: choiceLabel(theme), picture: <Hint theme={theme} label="sa" /> }))}
        />
      </Field>
      <div className="bbespoke-set-field">
        <Fold label="Hint letters, scroll step, custom CSS" open={moreOpen} onToggle={() => setMoreOpen(!moreOpen)} />
        {moreOpen ? <KeysMore settings={settings} chars={config.chars} scrollStep={config.scrollStep} customCss={config.customCss} /> : null}
      </div>
    </>
  );
  return <Split controls={controls} sample={<KeysSample theme={config.theme} chars={config.chars} enabled={config.enabled} />} />;
}

function KeysMore({ settings, chars, scrollStep, customCss }: { settings: PluginSettings; chars: string; scrollStep: number; customCss: string }) {
  return (
    <div className="bbespoke-set-more">
      <Field label="Hint letters" note="Home row first; at least two letters.">
        <CommitText label="Hint letters" value={chars} className="is-mono" onCommit={(next) => settings.set("hintCharacters", parseChars(next))} />
      </Field>
      <Field label="Scroll step" note="Pixels for j and k.">
        <CommitText
          label="Scroll step"
          value={String(scrollStep)}
          className="is-short"
          onCommit={(next) => {
            const step = Math.round(Number(next));
            if (step > 0 && step <= MAX_SCROLL_STEP) settings.set("scrollStep", step);
          }}
        />
      </Field>
      <Field label="Custom CSS" note="Applied after the hint style. See the bbespoke-keys skill for the --bbespoke-keys-* variables.">
        <CommitText label="Custom CSS" value={customCss} multiline className="is-mono" onCommit={(next) => settings.set("customCss", next)} />
      </Field>
    </div>
  );
}

function KeysSample({ theme, chars, enabled }: { theme: Theme; chars: string; enabled: boolean }) {
  return (
    <div className="bbespoke-set-keys-sample">
      <div className="bbespoke-set-fake-buttons">
        {SAMPLE_BUTTONS.map((name, index) => (
          <span key={name} className="bbespoke-set-fake-button">
            {name}
            {enabled ? (
              <span className="bbespoke-set-fake-hint">
                <Hint theme={theme} label={chars[index % chars.length]! + chars[(index + 1) % chars.length]!} />
              </span>
            ) : null}
          </span>
        ))}
      </div>
      <span className="bbespoke-set-note">{enabled ? "Press f to show hints like these." : "Vim keys are off."}</span>
    </div>
  );
}
