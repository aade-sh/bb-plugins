// In-page UI audit, injected into a rendered (scrambled) page snapshot by
// ui-audit.py. Checks every element in BBespoke's chrome zones against the
// design rules and writes the findings as JSON into #bbespoke-audit-result.
(() => {
  const ZONES = {
    "work row": "[data-timeline-row-list] .group\\/timeline-row > :is(button, div.inline-flex)",
    "thinking row": "div.mt-4 > * .group\\/timeline-row > :is(button, div.inline-flex)",
    "composer controls": "[data-promptbox-action-row]",
    "composer footer": "[data-follow-up-composer-footer]",
    "banner": "[data-app-composer] > div.grid > section[aria-label]",
    "message actions": "[data-message-column] [data-message-action-metadata]",
    "info panel": "section[data-info-section], dl:has(> div > dt.m-0)",
    "context card": "[data-thread-context-card]",
    "sidebar": "[data-bbespoke-list], [data-bbespoke-header-search]",
    "popover": "[data-radix-popper-content-wrapper]",
    "palette": "[data-testid=\"command-palette\"]",
    "toast": ".bb-app-toast",
  };
  const SIZES = [9, 11, 11.5, 12, 12.5, 14];
  const MAPPED_ICONS = new Set(window.__AADE_MAPPED_ICONS__ || []);
  // Kept as bb draws them on purpose: brand marks, filled shapes, spinners.
  const KEPT_ICONS = new Set(["Github", "GithubFavicon", "Square", "Play", "Loading", "Spinner", "Circle"]);
  const LIMIT = 60;

  const describe = (el) => {
    const cls = (el.getAttribute("class") || "").split(/\s+/).filter(Boolean).slice(0, 6).join(".");
    const data = [...el.attributes].map((a) => a.name).filter((n) => n.startsWith("data-") || n === "role").slice(0, 3);
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${data.map((d) => `[${d}]`).join("")}`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim() !== "");
  const push = (list, item) => { if (list.length < LIMIT) list.push(item); };

  const findings = { size: [], mono: [], radius: [], clipped: [], icons: {} };
  const sizes = {};
  const counts = { size: 0, mono: 0, radius: 0, clipped: 0, elements: 0 };

  function checkText(zone, el, rootFamily) {
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    sizes[zone] = sizes[zone] || {};
    sizes[zone][size] = (sizes[zone][size] || 0) + 1;
    if (!SIZES.some((s) => Math.abs(s - size) < 0.05)) {
      counts.size += 1;
      push(findings.size, { zone, size, element: describe(el), chars: el.textContent.trim().length });
    }
    const mono = /mono/i.test(style.fontFamily) && !/mono/i.test(rootFamily) && !el.closest("pre, code, kbd");
    if (mono) {
      counts.mono += 1;
      push(findings.mono, { zone, family: style.fontFamily.slice(0, 40), element: describe(el) });
    }
    const cut = !el.closest(".sr-only") && el.scrollWidth > el.clientWidth + 1 && style.overflow.includes("hidden") && style.textOverflow !== "ellipsis";
    if (cut) {
      counts.clipped += 1;
      push(findings.clipped, { zone, element: describe(el), over: el.scrollWidth - el.clientWidth });
    }
  }

  function checkRadius(zone, el) {
    const style = getComputedStyle(el);
    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    if (radius <= 4.5) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 12 || r.height <= 12) return;
    const circle = Math.abs(r.width - r.height) < 1 && radius >= r.width / 2 - 0.5;
    if (circle) return;
    const painted = style.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== "none";
    if (!painted) return;
    counts.radius += 1;
    push(findings.radius, { zone, radius, element: describe(el) });
  }

  function auditZone(zone, root) {
    const rootFamily = getComputedStyle(root).fontFamily;
    for (const el of [root, ...root.querySelectorAll("*")]) {
      if (!visible(el)) continue;
      counts.elements += 1;
      if (ownText(el)) checkText(zone, el, rootFamily);
      checkRadius(zone, el);
    }
  }

  for (const [zone, selector] of Object.entries(ZONES)) {
    for (const root of document.querySelectorAll(selector)) auditZone(zone, root);
  }
  for (const icon of document.querySelectorAll("[data-icon-root][data-icon]")) {
    const name = icon.getAttribute("data-icon");
    if (!MAPPED_ICONS.has(name) && !KEPT_ICONS.has(name) && visible(icon)) findings.icons[name] = (findings.icons[name] || 0) + 1;
  }
  const out = document.createElement("pre");
  out.id = "bbespoke-audit-result";
  out.textContent = JSON.stringify({ counts, sizes, findings });
  document.body.append(out);
})();
