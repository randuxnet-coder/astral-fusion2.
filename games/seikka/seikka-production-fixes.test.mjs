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
const crystalQuest = () => read("./crystal-quest.mjs");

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
  mustContain("flight-runtime.mjs", runtime(), "onWindowStickMove", 6);
  mustContain("flight-runtime.mjs", runtime(), "Math.round(inp.throttle*100)");
  // SEIKKA-START-CAMERA01: the game starts in the raised free
  // overview, not in follow behind the head (Mika 2026-12-11).
  mustContain("flight-runtime.mjs", runtime(), "setMode?.(SEIKKA_START_CAMERA_MODE)");
  mustContain("flight-runtime.mjs", runtime(), 'SEIKKA_START_CAMERA_MODE = "free"');
  mustNotContain("flight-runtime.mjs", runtime(), 'setMode?.("follow")');
});

// ---- Unit A (v3): sustained flight input ---------------------------------
test("movement (v3/v9): permanent Lennä eteen flies forward, stick survives re-idded moves, ArrowUp gives thrust", () => {
  const src = runtime();
  mustContain("flight-runtime.mjs", src, "const external={forward:0};");
  mustContain("flight-runtime.mjs", src, "forwardButton.id=\"seikka-flight-forward\";");
  mustContain("flight-runtime.mjs", src, "actions.append(climb,forwardButton,descend)");
  mustContain("flight-runtime.mjs", src, "forwardKey=keys.has(\"w\")||upKey;");
  mustContain("flight-runtime.mjs", src, "const spool=!airborne&&lift>.35?.6:0;");
  mustContain("flight-runtime.mjs", src, "acceptStickMove", 3);
  // v10: the editor menu bar is hidden in game mode, so the stick and
  // permanent buttons sit at the bottom edge (safe-area aware).
  mustContain("flight-runtime.mjs", src, "#seikka-flight-stick{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom))");
  mustContain("flight-runtime.mjs", src, "#seikka-flight-actions{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom))");
});

// ---- Unit A (v4): repeated key presses + airborne Nouse Kaasu -----------
test("movement (v4): keys stay live across taps; lift counts as Kaasu in the air", () => {
  const src = runtime();
  mustContain("flight-runtime.mjs", src, "KEY_GRACE_MS", 3);
  mustContain("flight-runtime.mjs", src, "keyReleaseTimers", 10);
  mustContain("flight-runtime.mjs", src, "airborne&&lift>.35?.6:0", 2);
  mustContain("flight-runtime.mjs", src, "const spool=!airborne&&lift>.35?.6:0;");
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
  // 6x: 1 card HTML + 5 order assertions that reference the card id
  // (before release line, before title, before choices, before the
  // adventure guide, after the Senaatintori card). A duplicate card
  // would make it 7x, so the count still guards against duplicates.
  mustContain("online-entry-patch.mjs", src, 'id="astral-seikka-game"', 6);
  mustContain("online-entry-patch.mjs", src, "/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1", 2);
});

// ---- Unit C: mobile layout -------------------------------------------------
test("mobile: camera bar sits above the flight controls, watermark leaves the corner", () => {
  const src = boot();
  mustContain("boot.mjs", src, "[data-astral-seikka-watermark]{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:50%!important;");
  // v7: the camera bar lives in the draggable translucent box as a
  // wrapping grid with no height cap (Palauta is not cut off).
  mustContain("boot.mjs", src, "#seikka-camera-control-box #astral-camera-nav-bar{display:flex!important;position:static!important;");
  mustContain("boot.mjs", src, "max-height:none!important;overflow:visible!important;flex-wrap:wrap!important;");
  mustContain("boot.mjs", src, "installSeikkaCameraControlBox({ windowRef, documentRef })");
  mustContain("boot.mjs", src, "@media(max-height:500px){#astral-rabbit-eye-finder-d14f>div{max-height:150px!important}}");
});

// ---- Unit C (v3): top-left stack separated, bottom rows usable ------------
test("mobile (v3): title leaves the HUD corner, editor chrome leaves the game rows", () => {
  const src = boot();
  mustContain("boot.mjs", src, "#seikka-preview-title{display:none;position:fixed;right:max(12px,env(safe-area-inset-right));left:auto;top:52px;z-index:1500;");
  mustContain("boot.mjs", src, "#astral-board-observatory-signature,#astral-preset-launcher,#cz-dock,#seikkailu01-opening{display:none!important}");
  // v10: the whole editor chrome (menu bar/panel/quick tools, skin
  // header, Observatorio) is hidden in game mode for a full-screen
  // flight area; the small map shrinks further in short landscape.
  mustContain("boot.mjs", src, "#menu-core01-bar,#menu-core01-panel,#menu-core01-status,#menu-core02-quick,#menu-core02-quick-toggle,#menu-core02-header,#menu-core02-frame,#menu-core02-left,#menu-core02-title,#menu-core02-right,#menu-core02-structure,#menu-core02-views,#astral-board-observatory-signature,#astral-preset-launcher,#cz-dock,#seikkailu01-opening{display:none!important}");
  mustContain("boot.mjs", src, "@media(max-height:500px){.seikka-dragon-map{width:120px!important}}");
  mustContain("boot.mjs", src, "hideSeikkaEditorChrome(documentRef)", 3);
});

// ---- Unit D: map -----------------------------------------------------------
test("map: guarded dragon-map hook in boot, module in the build check list", () => {
  const src = boot();
  mustContain("boot.mjs", src, 'import("./dragon-map01.mjs").then(mapModule => {');
  mustContain("boot.mjs", src, "createSeikkaDragonMap({host: mapHost, documentRef, terrainSample,");
  mustContain("boot.mjs", src, "setWaypoint: point => point ? (windowRef.AstralSeikkaFlightRuntime?.setWaypoint?.(point) ?? false) : (windowRef.AstralSeikkaFlightRuntime?.clearWaypoint?.() ?? false),");
  mustContain("boot.mjs", src, "getWaypoint: () => windowRef.AstralSeikkaFlightRuntime?.waypoint?.() ?? null,");
  mustContain("boot.mjs", src, "getDragon: () => windowRef.AstralSeikkaFlightRuntime?.status?.().state ?? null,");
  mustContain("boot.mjs", src, "getQuest: () => crystalQuest.quest, initiallyOpen: true});");
  mustContain("boot.mjs", src, "windowRef.AstralSeikkaDragonMap = created;");
  mustContain("boot.mjs", src, "/* map is optional: flight and quest keep working */");
  mustContain("qa02-seikka-preview.mjs", qa02(), "'games/seikka/dragon-map01.mjs'");
  mustContain("qa02-seikka-preview.mjs", qa02(), "'games/seikka/waypoint-nav01.mjs'");
  mustContain("qa02-seikka-preview.mjs", qa02(), "moduleScriptsSyntaxChecked: 7,");
});

// ---- Unit D (v5): cancel really stops the flight, route hides, follow tracks
test("map (v5): cancel reaches the runtime, route toggle hides the marker, follow zooms", () => {
  const rt = runtime();
  mustContain("flight-runtime.mjs", rt, "if(point==null){waypointNav.clear();return true;}");
  const src = dragonMap();
  mustContain("dragon-map01.mjs", src, "if (destination && dragon && showRoute) {");
  mustContain("dragon-map01.mjs", src, "if (mapView.follow && mapView.zoom < 2) mapView.zoom = 2;");
  mustContain("dragon-map01.mjs", src, "cancelButton.disabled = !destination && !runtimeHasWaypoint;");
  mustContain("dragon-map01.mjs", src, "runtimeHasWaypoint = wp !== null && wp !== undefined;");
});

// ---- Unit D (v6): crystal freeze — dragon before crystals, tick survives
test("map (v6): toolbar above the canvas, follow centres at the edge, boot order dragon-first", () => {
  const src = dragonMap();
  // The toolbar must be appended before the canvas so its buttons stay
  // clickable in portrait (the camera bar covers the panel bottom).
  mustContain("dragon-map01.mjs", src, "body.append(toolbar, canvas);");
  mustNotContain("dragon-map01.mjs", src, "body.append(canvas);");
  // Follow centres exactly on the dragon even at the field edge.
  mustContain("dragon-map01.mjs", src, "view.follow === true ? wantX");
  mustContain("dragon-map01.mjs", src, "view.follow === true ? wantZ");
  // Boot: the crystal geometry is installed only AFTER the flight
  // runtime, so the dragon's parts sit before the crystal faces and
  // deleting a crystal face cannot shift the dragon's indices.
  const bootSrc = boot();
  mustContain("boot.mjs", bootSrc, "deferGeometry: true");
  mustContain("boot.mjs", bootSrc, "addSeikkaCrystalGeometry(editor, crystalQuest)");
  const quest = crystalQuest();
  mustContain("crystal-quest.mjs", quest, "export function addSeikkaCrystalGeometry");
  mustContain("crystal-quest.mjs", quest, "deferGeometry", 2);
  // The flight tick always schedules the next frame while running, even
  // when a quest step or the pilot update throws.
  const rt = runtime();
  mustContain("flight-runtime.mjs", rt, "if(running)raf=windowRef.requestAnimationFrame(tick);");
  mustContain("flight-runtime.mjs", rt, "catch(error){quest=null;recordDiagnostic(\"quest-update\",error);}");
});

test("map (v2): interactive — long-press navigation, real tools, zoom/follow", () => {
  const src = dragonMap();
  mustContain("dragon-map01.mjs", src, "SEIKKA_MAP_BOUNDS", 5);
  mustContain("dragon-map01.mjs", src, "worldToMap", 10);
  mustContain("dragon-map01.mjs", src, "dragonHeading", 2);
  mustContain("dragon-map01.mjs", src, "buildRealmRouteProjection", 2);
  mustContain("dragon-map01.mjs", src, "astral.seikka.map.v1");
  mustContain("dragon-map01.mjs", src, "SEIKKA_MAP_LONG_PRESS_MS", 2);
  mustContain("dragon-map01.mjs", src, "setWaypoint", 5);
  mustContain("dragon-map01.mjs", src, "getWaypoint", 4);
  mustContain("dragon-map01.mjs", src, "cancelDestination", 3);
  mustContain("dragon-map01.mjs", src, "viewBounds", 3);
  mustContain("dragon-map01.mjs", src, "longPressNav", 5);
  mustNotContain("dragon-map01.mjs", src, "onTarget");
  mustNotContain("dragon-map01.mjs", src, "companionTarget");
});
