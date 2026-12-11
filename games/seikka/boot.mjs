/**
 * Seikka Preview boot — opens the existing Liitutaulu 3D runtime directly
 * into the first Taivas field. This is a preview-only route flag.
 */
import { installSeikkaField01Geometry } from "./field01-geometry.mjs";
import { installSeikkaWatermark } from "./watermark.mjs";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";
import { installSeikkaCrystalQuest } from "./crystal-quest.mjs";

export function launchSeikkaPreview({
  windowRef = globalThis.window,
  documentRef = globalThis.document,
  geometryInstaller = installSeikkaField01Geometry,
  watermarkInstaller = installSeikkaWatermark,
  flightInstaller = installSeikkaFlightRuntime
} = {}) {
  if (!windowRef || !documentRef) return { ok: false, reason: "browser-unavailable" };
  if (windowRef.AstralSeikkaStorageIsolationFailed === true) {
    return { ok: false, reason: "preview-storage-isolation-failed" };
  }

  const button = documentRef.getElementById("board-3d-toggle");
  const editor = windowRef.Astral3MFEditorD12;
  const board = windowRef.AstralBoard3D;
  if (!button || !editor || typeof editor.addParts !== "function" || !board?.getStatus) {
    return { ok: false, reason: "shared-3d-runtime-unavailable" };
  }

  if (!board.getStatus().active) button.click();
  const status = board.getStatus();
  if (!status.active || !status.webglReady) {
    return { ok: false, reason: "shared-webgl-runtime-not-ready" };
  }

  const terrainSample = (x, z) => windowRef.AstralTerrainD14B?.sample?.(x, z);
  const installed = geometryInstaller(editor, { scope: "preview", terrainSample });
  if (!installed.ok) return { ok: false, reason: installed.reason || "field-geometry-failed" };
  editor.invalidate?.();

  const canvas = documentRef.getElementById("astral-3d-canvas");
  if (canvas) canvas.setAttribute("aria-label", "Seikka – Taivaan 3D-kenttä");

  watermarkInstaller({ documentRef, target: documentRef.body });
  const ground = terrainSample(0, 4);
  const home = [0, (Number.isFinite(ground) ? ground : -.57) + .40, 4];
  const crystalQuest = installSeikkaCrystalQuest(editor, { home, windowRef, documentRef });
  if (!crystalQuest.ok) return { ok: false, reason: crystalQuest.reason };
  const flight = flightInstaller({ windowRef, documentRef, questRuntime: crystalQuest.quest });
  import("./dragon-map01.mjs").then(mapModule => {
    try {
      const mapHost = canvas?.parentElement;
      if (!mapHost || typeof mapModule?.createSeikkaDragonMap !== "function") return;
      const created = mapModule.createSeikkaDragonMap({host: mapHost, documentRef, terrainSample,
        getDragon: () => windowRef.AstralSeikkaFlightRuntime?.status?.().state ?? null,
        getQuest: () => crystalQuest.quest, initiallyOpen: true});
      // Debug/test hook: the live map handle (panel, update, destroy).
      if (created) windowRef.AstralSeikkaDragonMap = created;
    } catch { /* map is optional: flight and quest keep working */ }
  }).catch(() => { /* map is optional */ });
  return {
    ok: true,
    world: "Avoin aloitusalue",
    entryGates: ["Taivas", "Helvetti"],
    firstRealm: "Taivas",
    renderer: "shared-Astral-WebGL",
    geometry: installed,
    flight,
    crystalQuest: { ok: crystalQuest.ok, total: crystalQuest.crystals.length, home: crystalQuest.home },
    camera: flight?.ok ? "shared-free-orbit-camera" : "shared-3D-camera"
  };
}

function installPreviewShell(documentRef) {
  if (documentRef.getElementById("seikka-preview-shell")) return;
  const style = documentRef.createElement("style");
  style.id = "seikka-preview-shell";
  style.textContent = `
    html,body,#stage{width:100%!important;height:100%!important;max-width:none!important}
    body{display:block!important;justify-content:initial!important}
    #stage{width:100vw!important;height:100dvh!important;max-width:none!important;background:#081426!important}
    #stage>*:not(#board-wrap){display:none!important}
    #board-wrap{position:absolute!important;inset:0!important;left:0!important;top:0!important;width:100%!important;height:100%!important;border-radius:0!important;z-index:1!important;background:#081426!important}
    #astral-3d-canvas{width:100%!important;height:100%!important;display:block!important}
    #board-wrap>svg,#board-wrap>#aim,#board-wrap>#selection{display:none!important}
    #back,#rabbit,#nose,#hint,#latest-note,#zoom-out,#zoom-in,#drawing-mode,#crop,#gyro-practice,#more,#status,#sheet,#board-3d-choice,#board-3d-toolbar,#board-3d-layers,#board-3d-state{display:none!important}
    #seikka-preview-title{position:fixed;left:max(12px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));z-index:20;padding:7px 11px;border:1px solid #d5bd85;border-radius:9px;background:#0c1c2cdd;color:#f5e8c9;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none}
    [data-astral-seikka-watermark]{color:#4b2b19!important;text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0!important}
    /* SEIKKA-MOBILE01: camera bar re-based above the flight controls; watermark out of the control corner */
    [data-astral-seikka-watermark]{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;z-index:122!important;font-size:12px!important;min-height:28px!important}
    #astral-camera-nav-bar{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 170px)!important;left:124px!important;right:84px!important;max-height:95px!important}
    @media(max-width:480px){#astral-camera-nav-bar{left:8px!important;right:8px!important;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 170px)!important}}
    @media(max-height:500px){#astral-rabbit-eye-finder-d14f>div{max-height:150px!important}}
  `;
  documentRef.head.append(style);
  const title = documentRef.createElement("div");
  title.id = "seikka-preview-title";
  title.textContent = "SEIKKA · KRISTALLISEIKKAILU";
  title.setAttribute("aria-label", "Seikka – Lohikäärmeen kristalliseikkailu");
  documentRef.body.append(title);
}

// Backward-compatible export: the existing Seikka test suite and legacy
// deep links still use this query-string predicate.
export function isSeikkaPreviewRequested(search = globalThis.location?.search || "") {
  const params = new URLSearchParams(search);
  return params.get("seikka") === "1" || params.get("seikkailu01") === "1";
}

export function isSeikkaStandaloneRequested(locationRef = globalThis.location) {
  return locationRef?.pathname === "/seikka" || locationRef?.pathname === "/seikka/" ||
    isSeikkaPreviewRequested(locationRef?.search || "");
}

if (isSeikkaStandaloneRequested()) {
  installPreviewShell(globalThis.document);
  const result = launchSeikkaPreview();
  const title = globalThis.document.getElementById("seikka-preview-title");
  if (title && !result.ok) {
    title.textContent = "SEIKKA · " + (result.reason || "KÄYNNISTYSVIRHE");
    title.setAttribute("role", "status");
  }
  globalThis.AstralSeikkaPreview = Object.freeze(result);
}
