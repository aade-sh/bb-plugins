// Keeps the settings attributes on <html> while the chat styles are mounted.
// A plugin reload can unmount the previous copy after the new one mounted, and
// that copy removes its attributes as it goes. Without them, app.css falls back
// to its defaults.

type AttributeTarget = Pick<Element, "getAttribute" | "setAttribute" | "removeAttribute">;

export type RootAttributeValues = Record<string, string>;

/** Set only the attributes that differ, so a MutationObserver does not loop. */
export function syncRootAttributes(root: AttributeTarget, wanted: RootAttributeValues) {
  for (const [name, value] of Object.entries(wanted)) {
    if (root.getAttribute(name) !== value) root.setAttribute(name, value);
  }
}

/** Remove only the attributes that still hold this copy's values. */
export function clearRootAttributes(root: AttributeTarget, wanted: RootAttributeValues) {
  for (const [name, value] of Object.entries(wanted)) {
    if (root.getAttribute(name) === value) root.removeAttribute(name);
  }
}

/** Apply the attributes now and again each time something changes or removes them. */
export function holdRootAttributes(root: Element, wanted: RootAttributeValues) {
  syncRootAttributes(root, wanted);
  const observer = new MutationObserver(() => syncRootAttributes(root, wanted));
  observer.observe(root, { attributes: true, attributeFilter: Object.keys(wanted) });
  return () => {
    observer.disconnect();
    clearRootAttributes(root, wanted);
  };
}
