/**
 * Seikka production fixes — structural regression guards.
 *
 * The Liitutaulu runtime (02cz-3d.js) and the build-time patches cannot run
 * in node (DOM/WebGL/build), so these tests assert the fix code is present
 * exactly once in the served source. Behavioural coverage lives in
 * flight-training.test.mjs, flight-runtime.test.mjs and
 * dragon-map01.test.mjs.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const read = rel => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const count = (text, needle) => text.split(needle).length - 1;
const mustContain = (label, text, needle, expected = 1) => {
  assert.equal(count(text, needle), expected, `${label}: expected ${expected}x ${JSON.stringify(needle)}`);
};
const mustNotContain = (label, text, needle) => {
  assert.equal(count(text, needle), 0, `${label}: must not contain ${JSON.stringify(needle)}`);
};

const cz = () => read("../../board-source/board/liitutaulu/02cz-3d.js");
const editorPatch = () => read("../../experiments/SCENE-CLOCK01/editor-patch.mjs");
const entryPatch = () => read("../../experiments/SEIKKAILU01/online-entry-patch.mjs");
const qa02 = () => read("../../experiments/qa02-seikka-preview.mjs");
const runtime = () => read("./flight-runtime.mjs");
const training = () => read("./flight-training.mjs");
const boot = () => read("./boot.mjs");
const dragonMap = () => read("./dragon-map01.mjs");

// ---- Unit A: camera + movement -------------------------------------------
test("camera: D14a saves the free pose and restores it on return to Vapaa", () => {
  const src = cz();
  mustContain("02cz-3d.js", src, "let d14SavedFreeCamera=null;");
  mustContain("02cz-3d.js", src, "d14SavedFreeCamera={focus:cameraFocus.slice()");
  mustContain("02cz-3d.js", src, "if(mode==='free'&&d14SavedFreeCamera)");
});

test("camera: eyes-mode eye is pushed outside the head bounding sphere", () => {
  const src = cz();
  mustContain("02cz-3d.js", src, "const headRadius=Math.max(.05,...ext.map(p=>Math.hypot(p[0]-head[0],p[1]-head[1],p[2]-head[2])));");
  mustContain("02cz-3d.js", src, "const clearance=(current.headRadius||0)+.06;");
  mustContain("02cz-3d.js", src, "if(horiz<need)from=from.map((v,i)=>v+current.forward[i]*(need-horiz));");
});

test("movement: canvas arrows do not fight the Seikka flight input", () => {
  const src = cz();
  mustContain("02cz-3d.js", src, "window.AstralSeikkaFlightRuntime&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)");
});

test("movement: lift spools the engine and the HUD shows throttle", () => {
  mustContain("flight-training.mjs", training(), "const liftSpool=!s.airborne&&c.lift>.35?.6:0;");
  mustContain("flight-runtime.mjs", runtime(), "Math.min(seconds,30)");
  mustContain("flight-runtime.mjs", runtime(), "try{stick.setPointerCapture(event.pointerId);}");
  mustContain("flight-runtime.mjs", runtime(), "onWindowStickMove", 3);
  mustContain("flight-runtime.mjs", runtime(), "Math.round(inp.throttle*100)");
  mustContain("flight-runtime.mjs", runtime(), 'setMode?.("follow")');
});

// ---- Unit B: loading stability + homepage link ---------------------------
test("loading: MENU-BOOT01 no longer blames the ResizeObserver warning", () => {
  const src = editorPatch();
  mustContain("editor-patch.mjs", src, "if(/ResizeObserver loop/i.test(s))return;");
  mustContain("editor-patch.mjs", src, "let start=0;let pane,label,copy,retry,timer;");
  mustContain("editor-patch.mjs", src, "function init(){if(pane||!document.body)return;start=Date.now();");
  mustContain("editor-patch.mjs", src, "const overdue=Date.now()-start>30000;");
  mustContain("editor-patch.mjs", src, "if(r.loaded&&r.active){clearInterval(timer);pane.remove();return;}");
});

test("loading: dock-height ResizeObserver only writes on real change", () => {
  const src = cz();
  mustContain("02cz-3d.js", src, "let lastDockHeight=-1;");
  mustContain("02cz-3d.js", src, "if(h!==lastDockHeight){lastDockHeight=h;");
});

test("loading: homepage gets a direct Seikka card", () => {
  const src = entryPatch();
  mustContain("online-entry-patch.mjs", src, 'id="astral-seikka-game"');
  mustContain("online-entry-patch.mjs", src, "/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1", 2);
});

// ---- Unit C: mobile layout -------------------------------------------------
test("mobile: camera bar sits above the flight controls, watermark leaves the corner", () => {
  const src = boot();
  mustContain("boot.mjs", src, "[data-astral-seikka-watermark]{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:50%!important;");
  mustContain("boot.mjs", src, "#astral-camera-nav-bar{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 170px)!important;left:124px!important;right:84px!important;");
  mustContain("boot.mjs", src, "@media(max-width:480px){#astral-camera-nav-bar{left:8px!important;right:8px!important;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 170px)!important}}");
  mustContain("boot.mjs", src, "@media(max-height:500px){#astral-rabbit-eye-finder-d14f>div{max-height:150px!important}}");
});

// ---- Unit D: map -----------------------------------------------------------
test("map: guarded dragon-map hook in boot, module in the build check list", () => {
  const src = boot();
  mustContain("boot.mjs", src, 'import("./dragon-map01.mjs").then(mapModule => {');
  mustContain("boot.mjs", src, "createSeikkaDragonMap({host: mapHost, documentRef, terrainSample,");
  mustContain("boot.mjs", src, "getDragon: () => windowRef.AstralSeikkaFlightRuntime?.status?.().state ?? null,");
  mustContain("boot.mjs", src, "getQuest: () => crystalQuest.quest, initiallyOpen: true});");
  mustContain("boot.mjs", src, "windowRef.AstralSeikkaDragonMap = created;");
  mustContain("boot.mjs", src, "/* map is optional: flight and quest keep working */");
  mustContain("qa02-seikka-preview.mjs", qa02(), "'games/seikka/dragon-map01.mjs'");
  mustContain("qa02-seikka-preview.mjs", qa02(), "moduleScriptsSyntaxChecked: 6,");
});

test("map: read-only v1 — dragon dot, crystals, home, route, no tap-to-move", () => {
  const src = dragonMap();
  mustContain("dragon-map01.mjs", src, "SEIKKA_MAP_BOUNDS", 3);
  mustContain("dragon-map01.mjs", src, "worldToMap", 7);
  mustContain("dragon-map01.mjs", src, "dragonHeading", 2);
  mustContain("dragon-map01.mjs", src, "buildRealmRouteProjection", 2);
  mustContain("dragon-map01.mjs", src, "astral.seikka.map.v1");
  mustNotContain("dragon-map01.mjs", src, "onTarget");
  mustNotContain("dragon-map01.mjs", src, "companionTarget");
});
