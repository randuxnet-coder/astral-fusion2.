import test from "node:test";
import assert from "node:assert/strict";
import { SEIKKA_WATERMARK, installSeikkaWatermark } from "./watermark.mjs";

function fakeDocument() {
  const elements = [];
  return {
    body: { append: element => elements.push(element) },
    createElement: tag => ({
      tagName: tag,
      style: { cssText: "" },
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; }
    }),
    querySelector(selector) {
      return elements.find(element => element.attributes?.["data-astral-seikka-watermark"] !== undefined) ?? null;
    },
    elements
  };
}

test("watermark is a discreet signature linking only to the Astral landing page", () => {
  assert.equal(SEIKKA_WATERMARK.label, "Mika Härkönen");
  assert.equal(SEIKKA_WATERMARK.href, "/aloita/");
  assert.match(SEIKKA_WATERMARK.ariaLabel, /etusivu/);
});

test("installer creates one accessible fixed watermark", () => {
  const documentRef = fakeDocument();
  const result = installSeikkaWatermark({ documentRef, target: documentRef.body });
  assert.equal(result.installed, true);
  assert.equal(result.element.tagName, "a");
  assert.equal(result.element.href, "/aloita/");
  assert.equal(result.element.textContent, "Mika Härkönen");
  assert.equal(result.element.attributes["aria-label"], "Avaa Astralin etusivu");
  assert.match(result.element.style.cssText, /position:fixed/);
  assert.match(result.element.style.cssText, /font:italic 600 clamp\(12px,2\.8vw,19px\)\/1 .*Segoe Script.*Brush Script MT.*cursive/);
  assert.match(result.element.style.cssText, /text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0/);
  assert.match(result.element.style.cssText, /opacity:\.62/);
  assert.equal(documentRef.elements.length, 1);
});

test("installer does not create duplicates", () => {
  const documentRef = fakeDocument();
  const first = installSeikkaWatermark({ documentRef, target: documentRef.body });
  const second = installSeikkaWatermark({ documentRef, target: documentRef.body });
  assert.equal(first.installed, true);
  assert.equal(second.installed, false);
  assert.equal(second.reason, "already-installed");
  assert.equal(documentRef.elements.length, 1);
});

test("installer fails closed when there is no document target", () => {
  assert.deepEqual(installSeikkaWatermark({ documentRef: null, target: null }), {
    installed: false,
    reason: "document-unavailable"
  });
});
