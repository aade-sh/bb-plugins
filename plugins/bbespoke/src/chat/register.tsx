// Chat: restyles bb's native chat in BeautifulUI's design
// language. Styling lives in app.css and lucide-icons.css, switched per
// feature by attributes on <html> that mirror the settings (settings.ts); this
// overlay renders nothing. It also runs the spatial tooltips, keeps looping
// animations in phase, glides the chat box to a new height when its text
// changes, grows a message you send into place, glides the thread instead of
// letting it jump, and registers the coins loader's paint worklet.
import type { PluginApp } from "../plugin-app.ts";
import "./app.css";
import "./lucide-icons.css";
import { useEffect } from "react";
import { useSettings } from "@get-bb/plugin-sdk/app";
import { rootAttributes } from "./settings.ts";
import { holdRootAttributes } from "./root-attributes.ts";
import { registerCoinsWorklet } from "./coins-worklet.ts";
import { mountSpatialTooltips } from "./spatial-tooltip.ts";
import { mountPhaseSync } from "./phase-sync.ts";
import { mountWhenMotionAllowed } from "./motion.ts";
import { mountComposerMotion } from "./composer-motion.ts";
import { mountSendMotion } from "./send-motion.ts";
import { mountThreadGlide } from "./thread-glide.ts";
import { useMotionOn } from "./motion-flags.ts";

function ChatStyles() {
  const { values, isLoading } = useSettings();
  const { loader, chips, corners, off } = rootAttributes(values);
  // TEMPORARY: the rail test switches for the CSS-only parts add their off tokens.
  const switches = { anchor: useMotionOn("anchor"), flow: useMotionOn("flow"), gaps: useMotionOn("gaps") };
  const allOff = [...off, ...Object.entries(switches).flatMap(([id, on]) => (on ? [] : [id]))];
  const offList = allOff.join(" ");

  useEffect(() => {
    // Until settings arrive the CSS defaults apply, which match the setting defaults.
    if (isLoading) return;
    return holdRootAttributes(document.documentElement, {
      "data-bbespoke-chat-loader": loader,
      "data-bbespoke-chat-chips": chips,
      "data-bbespoke-chat-corners": corners,
      "data-bbespoke-chat-off": offList,
    });
  }, [isLoading, loader, chips, corners, offList]);

  useEffect(() => mountPhaseSync(), []);

  const tooltips = !off.includes("actions");
  useEffect(() => (tooltips ? mountSpatialTooltips() : undefined), [tooltips]);

  const glideSwitch = useMotionOn("glide");
  const glide = !off.includes("prompt") && glideSwitch;
  useEffect(() => (glide ? mountWhenMotionAllowed(mountComposerMotion) : undefined), [glide]);

  const bubbleSwitch = useMotionOn("bubble");
  const bubbles = !off.includes("bubbles") && bubbleSwitch;
  useEffect(() => (bubbles ? mountWhenMotionAllowed(mountSendMotion) : undefined), [bubbles]);

  const flow = !allOff.includes("flow");
  useEffect(() => (flow ? mountWhenMotionAllowed(mountThreadGlide) : undefined), [flow]);

  // The coins loader paints through a CSS Paint Worklet; until it is registered (or if
  // it can't be) app.css keeps showing the drive loader instead of a blank icon.
  const coins = loader === "coins";
  useEffect(() => {
    if (!coins) return;
    let current = true;
    registerCoinsWorklet().then((ready) => {
      if (current && ready) document.documentElement.setAttribute("data-bbespoke-chat-coins-ready", "");
    });
    return () => {
      current = false;
      document.documentElement.removeAttribute("data-bbespoke-chat-coins-ready");
    };
  }, [coins]);
  return null;
}

export function registerChat(app: PluginApp) {
  app.slots.experimental_appOverlay({ id: "chat-styles", component: ChatStyles });
}
