// Chat tab: the working loader, corners, tool-call rows, and the restyle's
// parts. The loader tiles use the chat's own animations (chat/app.css).
import { useEffect, useState } from "react";
import { CHIP_STYLES, CORNERS, LOADERS, rootAttributes } from "../chat/settings.ts";
import { registerCoinsWorklet } from "../chat/coins-worklet.ts";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { cx } from "../sidebar/hooks.ts";
import type { SettingKey } from "./all-settings.ts";
import { Field, Fold, Split, Tiles } from "./controls.tsx";
import { CHAT_PARTS, choiceLabel } from "./model.ts";
import type { PluginSettings } from "./use-plugin-settings.ts";

type Loader = (typeof LOADERS)[number];
type Corners = (typeof CORNERS)[number];
type Chips = (typeof CHIP_STYLES)[number];

const PART_KEYS = CHAT_PARTS.flatMap(([, parts]) => parts.map(([key]) => key));

function useCoinsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = true;
    void registerCoinsWorklet().then((ok) => current && setReady(ok));
    return () => {
      current = false;
    };
  }, []);
  return ready;
}

function LoaderSample({ loader, coinsReady }: { loader: Loader; coinsReady: boolean }) {
  if (loader === "bb") return <span className="bbespoke-set-bb-loader"><LucideIcon name="file" className="bbespoke-set-icon" /></span>;
  return <span data-bbespoke-loader-sample={loader} data-ready={coinsReady ? "" : undefined} className="bbespoke-set-loader" />;
}

export function ChatTab({ settings }: { settings: PluginSettings }) {
  const [partsOpen, setPartsOpen] = useState(false);
  const coinsReady = useCoinsReady();
  const { values, set } = settings;
  const { loader, corners, chips } = rootAttributes(values);
  const on = (key: SettingKey) => values[key] !== false;
  const count = PART_KEYS.filter(on).length;

  const controls = (
    <>
      <Field label="Working">
        <Tiles
          label="Working"
          value={loader}
          onChange={(next) => set("loader", next)}
          choices={LOADERS.map((option) => ({ value: option, label: choiceLabel(option), picture: <LoaderSample loader={option} coinsReady={coinsReady} /> }))}
        />
      </Field>
      <Field label="Corners">
        <Tiles
          label="Corners"
          value={corners}
          onChange={(next) => set("corners", next)}
          choices={CORNERS.map((option) => ({ value: option, label: choiceLabel(option), picture: <CornerPicture corners={option} /> }))}
        />
      </Field>
      <Field label="Tool calls">
        <Tiles
          label="Tool calls"
          wide
          value={chips}
          onChange={(next) => set("toolChips", next)}
          choices={CHIP_STYLES.map((option) => ({ value: option, label: choiceLabel(option), picture: <ToolRow chips={option} name="app.css" /> }))}
        />
      </Field>
      <div className="bbespoke-set-field">
        <Fold label={`${count} of ${PART_KEYS.length} restyle parts on`} open={partsOpen} onToggle={() => setPartsOpen(!partsOpen)} />
        {partsOpen ? <PartsList on={on} onToggle={(key) => set(key, !on(key))} /> : null}
      </div>
    </>
  );
  const sample = (
    <ChatSample loader={loader} coinsReady={coinsReady} corners={corners} chips={chips} on={on} />
  );
  return <Split controls={controls} sample={sample} />;
}

function CornerPicture({ corners }: { corners: Corners }) {
  return (
    <span data-corners={corners} className="bbespoke-set-corner">
      <i />
    </span>
  );
}

function ToolRow({ chips, name }: { chips: Chips; name: string }) {
  return (
    <span data-chips={chips} className="bbespoke-set-toolrow">
      <LucideIcon name="file" className="bbespoke-set-icon-sm" />
      {name}
    </span>
  );
}

function PartsList({ on, onToggle }: { on: (key: SettingKey) => boolean; onToggle: (key: SettingKey) => void }) {
  return (
    <div className="bbespoke-set-parts">
      {CHAT_PARTS.map(([group, parts]) => (
        <div key={group} className="bbespoke-set-part-group">
          <span className="bbespoke-set-label">{group}</span>
          {parts.map(([key, label]) => (
            <button key={key} type="button" role="checkbox" aria-checked={on(key)} className="bbespoke-set-check" onClick={() => onToggle(key)}>
              <span className={cx("bbespoke-set-box", on(key) && "is-on")}>{on(key) ? <LucideIcon name="check" strokeWidth={3} /> : null}</span>
              {label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function ChatSample({
  loader,
  coinsReady,
  corners,
  chips,
  on,
}: {
  loader: Loader;
  coinsReady: boolean;
  corners: Corners;
  chips: Chips;
  on: (key: SettingKey) => boolean;
}) {
  return (
    <div className="bbespoke-set-chat" data-corners={corners}>
      <div className={cx("bbespoke-set-bubble", on("userBubbles") && "is-filled")}>Can we tidy the settings page?</div>
      <div className="bbespoke-set-working">
        <LoaderSample loader={loader} coinsReady={coinsReady} />
        Thinking…
      </div>
      <ToolRow chips={chips} name="Read app.css" />
      <p>
        The page lists <code className={cx(on("codeChips") && "is-chip")}>32</code> settings in one column.
        {on("streamingCaret") ? <span className="bbespoke-set-caret" /> : null}
      </p>
      <div className={cx("bbespoke-set-composer", on("promptBar") && "is-raised")}>
        Ask for follow-up changes
        <span className="bbespoke-set-send" />
      </div>
    </div>
  );
}
