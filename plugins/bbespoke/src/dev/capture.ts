// Builds a page snapshot in the browser: a copy of the document with every
// word scrambled, pictures blanked, scripts and frames dropped, and the page's
// CSS inlined, then gzip-compressed and base64-encoded for the server.
import { BLANK_IMAGE, CONTENT_ATTRIBUTES, DROPPED_SELECTOR, scrambleText } from "./scramble.ts";
import type { SnapshotMeta } from "./snapshot-contract.ts";

function scrambleTextNodes(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.tagName === "STYLE") continue;
    node.nodeValue = scrambleText(node.nodeValue ?? "");
  }
}

function scrambleAttributes(root: Element) {
  for (const name of CONTENT_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${name}]`)) {
      element.setAttribute(name, scrambleText(element.getAttribute(name) ?? ""));
    }
  }
}

function blankPictures(root: Element) {
  for (const image of root.querySelectorAll("img, image, source")) {
    image.removeAttribute("srcset");
    if (image.hasAttribute("src")) image.setAttribute("src", BLANK_IMAGE);
    if (image.hasAttribute("href")) image.setAttribute("href", BLANK_IMAGE);
  }
}

/** Every stylesheet's rules, the page's own and adopted ones; unreadable sheets are skipped. */
function pageCss(): string {
  const sheets = [...document.styleSheets, ...(document.adoptedStyleSheets ?? [])];
  return sheets.map(sheetCss).join("\n");
}

function sheetCss(sheet: CSSStyleSheet): string {
  try {
    return [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
  } catch {
    return "";
  }
}

function snapshotHtml(): string {
  const copy = document.documentElement.cloneNode(true) as HTMLElement;
  for (const element of copy.querySelectorAll(`${DROPPED_SELECTOR}, style`)) element.remove();
  scrambleTextNodes(copy);
  scrambleAttributes(copy);
  blankPictures(copy);
  const style = document.createElement("style");
  style.setAttribute("data-bbespoke-snapshot-css", "");
  style.textContent = pageCss();
  (copy.querySelector("head") ?? copy).append(style);
  return `<!doctype html>\n${copy.outerHTML}`;
}

async function gzipBase64(text: string): Promise<string> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function capturePage(): Promise<{ gzipBase64: string; meta: SnapshotMeta }> {
  const meta: SnapshotMeta = {
    width: window.innerWidth,
    height: window.innerHeight,
    pixelRatio: window.devicePixelRatio,
    takenAt: Date.now(),
  };
  return { gzipBase64: await gzipBase64(snapshotHtml()), meta };
}
