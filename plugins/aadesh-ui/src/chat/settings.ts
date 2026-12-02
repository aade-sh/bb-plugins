// Beautiful Chat settings → attributes on <html> that app.css switches on.
// Pure so it can be tested; values arrive from the settings store and are untrusted.

/** Pending-row loader. drive/dots/orbit are BeautifulUI's variants, coins is Originkit's
    Coin Loader; bb keeps BB's own icon. */
export const LOADERS = ["drive", "dots", "orbit", "coins", "bb"] as const;

/** Tool call rows: BB's plain row (the default), hairline only, or a filled chip. */
export const CHIP_STYLES = ["plain", "outline", "surface"] as const;

/** Corner radius: 4px everywhere (the default), or BeautifulUI's soft radii and pills. */
export const CORNERS = ["square", "soft"] as const;

/** Boolean settings → the token app.css looks for in `data-bui-off` when turned off. */
export const TOGGLES = {
  sideChatWidth: "side-chat-width",
  promptBar: "prompt",
  userBubbles: "bubbles",
  codeChips: "code",
  messageActions: "actions",
  workRows: "rows",
  shimmer: "shimmer",
  streamingCaret: "caret",
  approvalCard: "approval",
  selectionPill: "selection",
  unreadMarker: "unread",
  mergedBanners: "banners",
  minimizeWhileRunning: "minimize",
  treeLines: "tree",
  lucideIcons: "icons",
  threadPanel: "panel",
  appChrome: "chrome",
} as const;

export function rootAttributes(values: Record<string, unknown>) {
  return {
    loader: LOADERS.find((option) => option === values.loader) ?? "drive",
    chips: CHIP_STYLES.find((option) => option === values.toolChips) ?? "plain",
    corners: CORNERS.find((option) => option === values.corners) ?? "square",
    off: Object.entries(TOGGLES)
      .filter(([key]) => values[key] === false)
      .map(([, token]) => token),
  };
}
