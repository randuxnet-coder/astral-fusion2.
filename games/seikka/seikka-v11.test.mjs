/**
 * Seikka v11 tests — full-screen flight area, second pass.
 *
 * v10 was deployed and browser-tested on Mika's phone (portrait
 * 443x960 CSS px): the canvas stayed inset with dark bars top/bottom
 * and side margins, the Observatorio signature showed twice, the
 * white "Seikkailu01 · 0–120 s" button covered the joystick, the map
 * covered the HUD's third row and the camera-box pill, and the HUD
 * wrapped to three rows. Root cause: the menu skin insets the canvas
 * and re-shows the signature with !important rules whose specificity
 * beat v10's shell CSS. v11 out-specifies them.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { SEIKKA_EDITOR_CHROME_IDS, hideSeikkaEditorChrome } from "./boot.mjs";
import { seikkaMapClampPosition, seikkaMapDefaultLayout } from "./dragon-map01.mjs";

const read = rel => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

// Minimal CSS specificity: (ids, classes/attrs/pseudo-classes, elements).
// :not()/:is() contribute their argument's specificity, per spec.
function specificity(selector) {
  let rest = selector.trim();
  const inner = [];
  rest = rest.replace(/:(?:not|is|has)\(([^)]*)\)/g, (_, arg) => { inner.push(arg); return " "; });
  const ids = (rest.match(/#[\w-]+/g) || []).length;
  const classes = (rest.match(/\.[\w-]+/g) || []).length +
    (rest.match(/\[[^\]]*\]/g) || []).length +
    (rest.match(/:[\w-]+/g) || []).length;
  const elements = rest
    .replace(/#[\w-]+/g, " ").replace(/\.[\w-]+/g, " ")
    .replace(/\[[^\]]*\]/g, " ").replace(/:[\w-]+/g, " ")
    .split(/[\s>+~]+/).filter(t => /^[a-zA-Z][\w-]*$/.test(t)).length;
  const total = [ids, classes, elements];
  for (const arg of inner) {
    const sub = specificity(arg);
    total[0] += sub[0]; total[1] += sub[1]; total[2] += sub[2];
  }
  return total;
}
const beats = (a, b) => {
  const sa = specificity(a), sb = specificity(b);
  for (let i = 0; i < 3; i++) if (sa[i] !== sb[i]) return sa[i] > sb[i];
  return false;
};

test("shell CSS out-specifies the menu skin canvas inset (v11)", () => {
  const boot = read("./boot.mjs");
  // The exact menu-skin rule that inset the canvas in production.
  const menuWrap = "#stage.menu-core02-skin #board-wrap";
  const ourWrap = "html body #stage.menu-core02-skin #board-wrap";
  assert.ok(boot.includes(ourWrap + "{"),
    "shell targets the skinned stage wrap explicitly");
  assert.ok(beats(ourWrap, menuWrap),
    `${ourWrap} ${specificity(ourWrap)} must beat ${menuWrap} ${specificity(menuWrap)}`);
  assert.ok(!beats("#board-wrap", menuWrap),
    "v10's plain #board-wrap lost — that was the bug");
  // Every inset property the skin sets is overridden with !important.
  const rule = boot.slice(boot.indexOf(ourWrap + "{"));
  const decls = rule.slice(0, rule.indexOf("}"));
  for (const prop of ["left:0!important", "top:0!important", "right:0!important",
    "bottom:0!important", "width:100%!important", "height:100%!important",
    "position:absolute!important"]) {
    assert.ok(decls.includes(prop), `board-wrap override sets ${prop}`);
  }
  assert.match(boot, /html body #stage,html body #stage\.menu-core02-skin\{position:fixed!important;inset:0!important/,
    "stage itself fills the viewport");
  assert.match(boot, /html body #stage #board-wrap #astral-3d-canvas\{[^}]*width:100%!important;height:100%!important/,
    "canvas fills the wrap edge to edge");
});

test("signature and Seikkailu01 button hide against menu-skin !important (v11)", () => {
  const boot = read("./boot.mjs");
  const menuSig =
    "html.menu-core02-unified-entry body #stage.menu-core02-skin #astral-board-observatory-signature";
  const ourSig =
    "html.menu-core02-unified-entry body main#stage.menu-core02-skin a#astral-board-observatory-signature";
  assert.ok(boot.includes(ourSig + ","),
    "shell carries the high-specificity signature hide");
  assert.ok(beats(ourSig, menuSig),
    `${ourSig} ${specificity(ourSig)} must beat menu skin ${specificity(menuSig)}`);
  assert.ok(boot.includes("html body button#seikkailu01-opening{display:none!important"),
    "white Seikkailu01 button hidden in game mode");
  assert.ok(SEIKKA_EDITOR_CHROME_IDS.includes("seikkailu01-opening"));
  assert.ok(SEIKKA_EDITOR_CHROME_IDS.includes("astral-board-observatory-signature"));

  // Inline hide uses !important so author !important cannot revive it.
  const mk = id => {
    const calls = [];
    return {
      id, dataset: {}, textContent: "", calls,
      style: {
        display: "",
        setProperty(prop, value, priority) {
          calls.push([prop, value, priority]);
          if (prop === "display") this.display = value;
        }
      }
    };
  };
  const signature = mk("astral-board-observatory-signature");
  const opening = mk("seikkailu01-opening");
  const byId = new Map([[signature.id, signature], [opening.id, opening]]);
  const documentRef = {
    getElementById: id => byId.get(id) || null,
    querySelectorAll: () => []
  };
  assert.equal(hideSeikkaEditorChrome(documentRef), 2);
  for (const el of [signature, opening]) {
    assert.deepEqual(el.calls, [["display", "none", "important"]],
      `${el.id} hidden with inline !important`);
    assert.equal(el.dataset.seikkaEditorChrome, "hidden");
  }
  assert.equal(hideSeikkaEditorChrome(documentRef), 0, "idempotent");

  // SEIKKA title pill is gone from the flight area; only the boot
  // error path re-shows it.
  assert.match(boot, /#seikka-preview-title\{display:none;/,
    "title pill hidden in game mode");
  assert.match(boot, /title\.style\.display = "block";\s*\n\s*title\.textContent = "SEIKKA · "/,
    "title pill returns only as the start-error banner");
});

test("map size/position clamps keep HUD and camera box clear (v11)", () => {
  const layout = seikkaMapDefaultLayout({ width: 443, height: 960 });
  assert.deepEqual(layout, { width: 132, top: 64, minimized: false });
  assert.ok(layout.width / 443 < 0.32, "map under a third of portrait width");
  assert.ok(layout.top >= 64, "map starts below the two-row HUD");
  assert.deepEqual(seikkaMapDefaultLayout({ width: 960, height: 443 }),
    { width: 120, top: 64, minimized: true }, "short landscape small + minimized");

  // Saved position from an older layout parked over the HUD: pushed below it.
  assert.deepEqual(
    seikkaMapClampPosition({ left: 8, top: 8 }, { width: 443, height: 960 }, { width: 132, height: 220 }),
    { left: 8, top: 64 }, "saved top-left position leaves the HUD reserve");
  // Saved position off-host: clamped inside.
  const clamped = seikkaMapClampPosition(
    { left: 900, top: 1400 }, { width: 443, height: 960 }, { width: 132, height: 220 });
  assert.ok(clamped.left + 132 <= 443 - 4 && clamped.top + 220 <= 960 - 4,
    "saved position clamped inside the host");
  // A deliberate right-side position near the top is not moved.
  assert.deepEqual(
    seikkaMapClampPosition({ left: 300, top: 8 }, { width: 443, height: 960 }, { width: 132, height: 220 }),
    { left: 300, top: 8 }, "right-side map may stay at the top");

  const map = read("./dragon-map01.mjs");
  assert.match(map, /max-width:min\(" \+ mapLayout\.width \+ "px,36vw\)/,
    "oversized/saved panel capped at 36vw");
  assert.match(map, /if \(open\) clampPanelIntoHost\(\);\s*\n\s*applyVisibility\(\);/,
    "saved position clamped on install, not only on drag");
});

test("z-order: flight controls > camera box > map > HUD (v11)", () => {
  const boot = read("./boot.mjs");
  const map = read("./dragon-map01.mjs");
  const runtime = read("./flight-runtime.mjs");
  const z = (src, re) => Number(src.match(re)[1]);
  const boxZ = z(boot, /box\.style\.cssText = "position:absolute;z-index:(\d+)/);
  const mapZ = z(map, /panel\.style\.cssText = "position:absolute;left:8px;top:" \+ mapLayout\.top \+ "px;z-index:(\d+)/);
  const reopenZ = z(map, /reopen\.style\.cssText = "position:absolute;left:8px;top:" \+ mapLayout\.top \+ "px;z-index:(\d+)/);
  const stickZ = z(runtime, /#seikka-flight-stick\{[^}]*z-index:(\d+)/);
  const hudZ = z(runtime, /#seikka-flight-hud\{[^}]*z-index:(\d+)/);
  assert.ok(stickZ > boxZ, `flight controls ${stickZ} above camera box ${boxZ}`);
  assert.ok(boxZ > mapZ, `camera box pill ${boxZ} clickable above map ${mapZ}`);
  assert.equal(reopenZ, mapZ, "map reopen pill shares the map layer");
  assert.ok(mapZ > hudZ, `map ${mapZ} above HUD ${hudZ}`);
  assert.match(runtime, /#seikka-flight-hud\{[^}]*pointer-events:none/,
    "HUD never blocks clicks");
});

test("HUD is two rows and narrow (v11)", () => {
  const runtime = read("./flight-runtime.mjs");
  assert.match(runtime, /#seikka-flight-hud\{[^}]*max-width:min\(78vw,380px\)/,
    "HUD narrower than v10's 58vw/300px");
  assert.match(runtime, /#seikka-flight-hud strong\{display:block;[^}]*white-space:nowrap/,
    "heading is its own single row");
  assert.match(runtime, /#seikka-flight-hud span\{display:block;[^}]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/,
    "readings are one ellipsised row, never a third row");
  for (const src of [read("./boot.mjs"), read("./dragon-map01.mjs"), runtime]) {
    assert.equal(src.includes("backdrop-filter"), false, "no backdrop blur returns");
  }
});
