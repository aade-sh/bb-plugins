import type { PluginApp } from "../plugin-app.ts";

export function registerAgentIcons(app: PluginApp) {
  if (typeof app.slots.experimental_providerIcon !== "function") return;
  app.slots.experimental_providerIcon({
    providerKind: "agent",
    providerId: "acp-antigravity",
    icon: AntigravityIcon,
  });
}

function AntigravityIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="6" r="2.5" />
      <path d="M14 5C8.5 5.5 3.5 10 3.5 14.5c0 3 2.5 5 5.5 5 4.5 0 9-3.5 10.5-8" />
    </svg>
  );
}
