// bb-plugin-beautiful-chat — restyles BB's native chat in BeautifulUI's design
// language. Styling lives in app.css, switched per feature by attributes on
// <html> that mirror the plugin settings; this overlay renders nothing.
import type { PluginApp } from "../plugin-app.ts";
import "./app.css";
import "./lucide-icons.css";
import { useEffect } from "react";
import { useSettings } from "@get-bb/plugin-sdk/app";
import { rootAttributes } from "./settings";
import { holdRootAttributes } from "./root-attributes";
import { registerCoinsWorklet } from "./coins-worklet";
import { mountSpatialTooltips } from "./spatial-tooltip";
import { mountPhaseSync } from "./phase-sync";

function BeautifulChatStyles() {
  const { values, isLoading } = useSettings();
  const { loader, chips, corners, off } = rootAttributes(values ?? {});
  const offList = off.join(" ");

  useEffect(() => {
    // Until settings arrive the CSS defaults apply, which match the setting defaults.
    if (isLoading) return;
    return holdRootAttributes(document.documentElement, {
      "data-bui-loader": loader,
      "data-bui-chips": chips,
      "data-bui-corners": corners,
      "data-bui-off": offList,
    });
  }, [isLoading, loader, chips, corners, offList]);

  useEffect(() => mountPhaseSync(), []);

  const tooltips = !off.includes("actions");
  useEffect(() => (tooltips ? mountSpatialTooltips() : undefined), [tooltips]);

  // The coins loader paints through a CSS Paint Worklet; until it is registered (or if
  // it can't be) app.css keeps showing the drive loader instead of a blank icon.
  const coins = loader === "coins";
  useEffect(() => {
    if (!coins) return;
    let current = true;
    registerCoinsWorklet().then((ready) => {
      if (current && ready) document.documentElement.setAttribute("data-bui-coins-ready", "");
    });
    return () => {
      current = false;
      document.documentElement.removeAttribute("data-bui-coins-ready");
    };
  }, [coins]);
  return null;
}

export function registerChat(app: PluginApp) {
  app.slots.experimental_appOverlay({ id: "beautiful-chat-styles", component: BeautifulChatStyles });
}
