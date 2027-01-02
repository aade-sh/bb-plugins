// Sidebar: a calm thread list after T3 Code's sidebar, plus the icon rail and its compact top bar.
import type { PluginApp } from "../plugin-app.ts";
import "./sidebar.css";
import { LucideIcon } from "./LucideIcon.tsx";
import { ThreadList } from "./ThreadList.tsx";
import { RailNavigation } from "./RailNavigation.tsx";
import { TopBar } from "./TopBar.tsx";

export function registerSidebar(app: PluginApp) {
  app.experimental_icons?.register({
    name: "bbespoke/eye",
    component: ({ className }) => <LucideIcon name="eye" className={className} />,
  });
  app.experimental_icons?.register({
    name: "bbespoke/eye-off",
    component: ({ className }) => <LucideIcon name="eye-off" className={className} />,
  });
  app.experimental_icons?.register({
    name: "bbespoke/layers-2",
    component: ({ className }) => <LucideIcon name="layers-2" className={className} />,
  });

  app.slots.experimental_threadList({
    id: "list",
    title: "BBespoke",
    description: "One three-line card per thread, two text sizes.",
    component: ThreadList,
  });

  // bb's icon rail with a T3-style header: search and a small New thread
  // button on one row, instead of a full-width New thread row.
  app.slots.experimental_sidebarNavigation({
    id: "rail",
    title: "BBespoke rail",
    description: "bb's icon rail with search and New thread on one compact row.",
    placement: "rail",
    component: RailNavigation,
    headerComponent: TopBar,
  });
}
