// Sidebar: a calm thread list after T3 Code's sidebar, plus the icon rail and its compact top bar.
import type { PluginApp } from "../plugin-app.ts";
import "./sidebar.css";
import { ThreadList } from "./ThreadList.tsx";
import { RailNavigation } from "./RailNavigation.tsx";
import { TopBar } from "./TopBar.tsx";

export function registerSidebar(app: PluginApp) {
  app.slots.experimental_threadList({
    id: "list",
    title: "aadesh UI",
    description: "One three-line card per thread, two text sizes.",
    component: ThreadList,
  });

  // bb's icon rail with a T3-style header: search and a small New thread
  // button on one row, instead of a full-width New thread row.
  app.slots.experimental_sidebarNavigation({
    id: "rail",
    title: "aadesh UI rail",
    description: "bb's icon rail with search and New thread on one compact row.",
    placement: "rail",
    component: RailNavigation,
    headerComponent: TopBar,
  });
}
