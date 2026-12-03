// Chat settings (from Beautiful Chat): the appearance switches app.css reads through attributes on <html>.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { CHIP_STYLES, CORNERS, LOADERS } from "./settings.ts";

type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];

export const chatSettings = {
  loader: {
    type: "select",
    label: "Chat · Loading animation",
    description: "Icon on pending work rows. drive: pixel grid sweep; dots: round pixels; orbit: pixels circling the edge; coins: a ring of tumbling coins; bb: BB's own icon.",
    options: [...LOADERS],
    default: "drive",
  },
  shimmer: {
    type: "boolean",
    label: "Chat · Label shimmer",
    description: "BeautifulUI's brighter, faster shimmer on pending labels such as “Thinking…” and “Running”.",
    default: true,
  },
  corners: {
    type: "select",
    label: "Chat · Corners",
    description: "square: 4px corners everywhere, pills included; soft: BeautifulUI's rounded corners and pill buttons.",
    options: [...CORNERS],
    default: "square",
  },
  toolChips: {
    type: "select",
    label: "Chat · Tool call rows",
    description: "plain: no background or border; outline: hairline only; surface: filled chip with a hairline.",
    options: [...CHIP_STYLES],
    default: "plain",
  },
  workRows: {
    type: "boolean",
    label: "Chat · Compact work rows",
    description: "Pill-shaped row headers, 12.5px text, monospace durations, a guide line under expanded details, smoother expand.",
    default: true,
  },
  streamingCaret: {
    type: "boolean",
    label: "Chat · Streaming caret",
    description: "A caret at the end of the reply while a run is live.",
    default: true,
  },
  approvalCard: {
    type: "boolean",
    label: "Chat · Approval cards",
    description: "Raised cards with pill buttons for permission requests and agent questions.",
    default: true,
  },
  sideChatWidth: {
    type: "boolean",
    label: "Chat · Side chat width limit",
    description: "Limit side chat messages and the composer to the main chat's width.",
    default: true,
  },
  promptBar: {
    type: "boolean",
    label: "Chat · Prompt bar",
    description: "Raised composer, 28px controls, filled send button, background-commands card.",
    default: true,
  },
  userBubbles: {
    type: "boolean",
    label: "Chat · User message bubbles",
    description: "Soft filled bubbles for your messages.",
    default: true,
  },
  codeChips: {
    type: "boolean",
    label: "Chat · Code chips",
    description: "Hairline chips for inline code and hairline cards for code blocks.",
    default: true,
  },
  selectionPill: {
    type: "boolean",
    label: "Chat · Selection pill",
    description: "Pill style for the Add to chat / Reply in side chat popover on selected text.",
    default: true,
  },
  treeLines: {
    type: "boolean",
    label: "Chat · Tree lines",
    description: "Indent the rows of an expanded work group under its header and connect them with tree lines.",
    default: true,
  },
  minimizeWhileRunning: {
    type: "boolean",
    label: "Chat · Minimize prompt while generating",
    description: "Shrink the prompt box to one line while a response is generating; click into it to expand for a follow-up.",
    default: true,
  },
  mergedBanners: {
    type: "boolean",
    label: "Chat · Merged banner stack",
    description: "Group the cards above the composer (background commands, git, parent and child threads) into one card with hairline dividers.",
    default: true,
  },
  unreadMarker: {
    type: "boolean",
    label: "Chat · Unread marker",
    description: "Mark the first unread row with a quiet \"New\" after its label and a small green dot, without the rule line.",
    default: true,
  },
  appChrome: {
    type: "boolean",
    label: "Chat · App chrome",
    description: "The rest of bb at the same scale: menus, dialogs, tooltips, toasts, the command palette, file tabs and previews, Settings and Plugins pages. 12px text, 11.5px notes, 4px corners, rings inside clipped edges.",
    default: true,
  },
  threadPanel: {
    type: "boolean",
    label: "Chat · Thread panel",
    description: "The Info tab beside the chat at the chat's sizes: 12.5px rows and values, 12px section headings, 11.5px details, 4px badges and pills.",
    default: true,
  },
  lucideIcons: {
    type: "boolean",
    label: "Chat · Lucide icons",
    description: "Draw bb's message, composer, and footer icons (copy, edit, fork, link, more, plus, mic, folder, machine, branch, chevrons) as Lucide icons, like the sidebar and rail.",
    default: true,
  },
  messageActions: {
    type: "boolean",
    label: "Chat · Message actions",
    description: "Spatial tooltips that glide along rows of 3+ icon buttons, plus hover chips.",
    default: true,
  },
} satisfies SettingsDefinition;
