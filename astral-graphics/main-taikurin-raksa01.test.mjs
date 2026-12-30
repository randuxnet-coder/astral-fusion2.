import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raksaPath = resolve(root, "astral-graphics/main-taikurin-raksa01.mjs");

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

test("taikurin-raksa: jokainen käytetty Babylon-jäsen on nimiavaruudessa (VertexBuffer-regressio)", async () => {
  // Tuotannossa 2026-12-30 Raksa ei käynnistynyt lainkaan:
  // "Cannot read properties of undefined (reading 'PositionKind')" —
  // sivu käytti Babylon.VertexBufferia ja Babylon.PointerEventTypesiä,
  // joita BabylonRuntime.mjs:n kuratoitu nimiavaruus ei vienyt.
  // Bundleri hyväksyy viittauksen, joten vika näkyy vasta selaimessa
  // käynnistyksessä. Tämä testi lukee Raksan lähteestä kaikki
  // Babylon.<Nimi>-viittaukset ja vaatii jokaisen nimiavaruudesta,
  // jotta sama virheluokka ei toistu.
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const source = stripComments(readFileSync(raksaPath, "utf8"));
  const used = new Set([...source.matchAll(/Babylon\.([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]));
  assert.ok(used.size > 0, "Raksa käyttää Babylon-nimiavaruutta");
  for (const name of [...used].sort()) {
    assert.ok(name in Babylon && Babylon[name] != null,
      `Babylon.${name} puuttuu BabylonRuntime-nimiavaruudesta (sivu kaatuu käynnistyksessä)`);
  }
  assert.ok("VertexBuffer" in Babylon, "VertexBuffer (kaivulaikun pintadata) on nimiavaruudessa");
  assert.ok("PointerEventTypes" in Babylon, "PointerEventTypes (kojun valinta napauttamalla) on nimiavaruudessa");
});

test("taikurin-raksa: kaivulaikun ja kojunvalinnan käyttämät Babylon-vakiot ovat oikeat", async () => {
  const { Babylon } = await import("./BabylonRuntime.mjs");
  assert.ok(Babylon.VertexBuffer != null, "VertexBuffer on nimiavaruudessa");
  assert.equal(Babylon.VertexBuffer.PositionKind, "position", "PositionKind on 'position'");
  assert.equal(Babylon.VertexBuffer.NormalKind, "normal", "NormalKind on 'normal'");
  assert.ok(Babylon.PointerEventTypes != null, "PointerEventTypes on nimiavaruudessa");
  assert.equal(typeof Babylon.PointerEventTypes.POINTERPICK, "number", "POINTERPICK on numero");
});
