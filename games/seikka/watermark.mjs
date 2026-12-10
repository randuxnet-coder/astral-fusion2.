/**
 * Seikka watermark — the only in-game doorway back to the Astral landing page.
 * Kept intentionally small and visually close to the existing Astral signature.
 */
export const SEIKKA_WATERMARK = Object.freeze({
  label: "Mika Härkönen",
  href: "/aloita/",
  ariaLabel: "Avaa Astralin etusivu",
  selector: "[data-astral-seikka-watermark]"
});

export function installSeikkaWatermark({
  documentRef = globalThis.document,
  target = documentRef?.body
} = {}) {
  if (!documentRef?.createElement || !target?.append) {
    return { installed: false, reason: "document-unavailable" };
  }

  const existing = documentRef.querySelector?.(SEIKKA_WATERMARK.selector);
  if (existing) return { installed: false, reason: "already-installed", element: existing };

  const link = documentRef.createElement("a");
  link.href = SEIKKA_WATERMARK.href;
  link.textContent = SEIKKA_WATERMARK.label;
  link.setAttribute("aria-label", SEIKKA_WATERMARK.ariaLabel);
  link.setAttribute("data-astral-seikka-watermark", "");
  link.style.cssText = [
    "position:fixed",
    "right:max(8px,env(safe-area-inset-right))",
    "bottom:max(8px,env(safe-area-inset-bottom))",
    "z-index:2147483645",
    "display:inline-flex",
    "align-items:center",
    "min-height:34px",
    "padding:2px 9px",
    "border:1px solid #d5bd85",
    "border-radius:6px",
    "background:#101e2a",
    "color:#4b2b19",
    "font:italic 600 clamp(12px,2.8vw,19px)/1 \"Segoe Script\",\"Brush Script MT\",cursive",
    "text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0",
    "text-decoration:none",
    "opacity:.62",
    "touch-action:manipulation"
  ].join(";");

  target.append(link);
  return { installed: true, element: link };
}
