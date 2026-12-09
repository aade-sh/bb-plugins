// Chat settings → attributes on <html> that app.css switches on.
// Pure so it can be tested; values arrive from the settings store and are untrusted.
import { oneOf } from "../values.ts";

/** Pending-row loader. drive/dots/orbit are BeautifulUI's variants, coins is Originkit's
    Coin Loader; bb keeps BB's own icon. */
export const LOADERS = ["drive", "dots", "orbit", "coins", "bb"] as const;

/** Tool call rows: BB's plain row (the default), hairline only, or a filled chip. */
export const CHIP_STYLES = ["plain", "outline", "surface"] as const;

/** Corner radius: 4px everywhere (the default), or BeautifulUI's soft radii and pills. */
export const CORNERS = ["square", "soft"] as const;

/** The select settings' defaults; app.css draws these when no attribute is set. */
export const CHAT_DEFAULTS = { loader: "drive", toolChips: "plain", corners: "square" } as const;

/** Boolean settings → the token app.css looks for in `data-bbespoke-chat-off` when turned off. */
export const TOGGLES = {
  sideChatWidth: "side-chat-width",
  promptBar: "prompt",
  userBubbles: "bubbles",
  codeChips: "code",
  messageActions: "actions",
  workRows: "rows",
  shimmer: "shimmer",
  streamingCaret: "caret",
  bottomAnchor: "anchor",
  noJumps: "flow",
  workingInGaps: "gaps",
  approvalCard: "approval",
  selectionPill: "selection",
  unreadMarker: "unread",
  mergedBanners: "banners",
  treeLines: "tree",
  lucideIcons: "icons",
  threadPanel: "panel",
  appChrome: "chrome",
} as const;

/** Settings that have not loaded (undefined) read as all defaults. */
export function rootAttributes(values: Readonly<Record<string, unknown>> = {}) {
  return {
    loader: oneOf(LOADERS, values.loader, CHAT_DEFAULTS.loader),
    chips: oneOf(CHIP_STYLES, values.toolChips, CHAT_DEFAULTS.toolChips),
    corners: oneOf(CORNERS, values.corners, CHAT_DEFAULTS.corners),
    off: Object.entries(TOGGLES)
      .filter(([key]) => values[key] === false)
      .map(([, token]) => token),
  };
}
