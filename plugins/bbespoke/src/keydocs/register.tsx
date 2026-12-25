// Key docs: first section of each thread's Info tab, listing marked storage docs.
import type { PluginApp } from "../plugin-app.ts";
import "./keydocs.css";
import { KeyDocsSection } from "./KeyDocsSection.tsx";

// Sorts before bb's own Info tab groups (1_related, 2_changes, 3_storage).
const KEY_DOCS_GROUP = "0_key";

export function registerKeyDocs(app: PluginApp) {
  if (typeof app.slots.experimental_threadInfoSection !== "function") return;
  app.slots.experimental_threadInfoSection({
    id: "key-docs",
    group: KEY_DOCS_GROUP,
    order: 0,
    component: KeyDocsSection,
  });
}
