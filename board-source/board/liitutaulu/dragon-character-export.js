// Astral dragon -> shared character library export. No copy of the model is kept in the game.
(() => {
  "use strict";
  const MODULE_URL = "/games/astral-chase/dragon-character-package.mjs";
  const BUTTON_ID = "astral-dragon-library-export";
  const say = message => {
    const status = document.getElementById("game-status") || document.getElementById("status");
    if (status) status.textContent = message;
    else window.dispatchEvent(new CustomEvent("astral:dragon-export-status", { detail: { message } }));
  };

  function makeRenderMesh(part) {
    const skin = part.skin || window.AstralSkin?.fit(part, "solid");
    if (!skin) throw new Error("Pinnan muodostus epäonnistui: " + (part.name || part.sourceId));
    part.skin = skin;
    if (Array.isArray(skin.faces) && skin.faces.length) {
      part.renderMesh = { points: part.points.map(point => point.slice()), faces: skin.faces.map(face => face.slice()) };
      return;
    }
    const polygons = window.AstralSkin?.polygons(part) || [];
    const points = [], faces = [], indexes = new Map();
    const vertex = point => {
      const key = point.map(value => Number(value).toFixed(7)).join(",");
      if (!indexes.has(key)) {
        indexes.set(key, points.length);
        points.push(point.slice());
      }
      return indexes.get(key);
    };
    for (const polygon of polygons) {
      if (!Array.isArray(polygon?.v) || polygon.v.length < 3) continue;
      const face = polygon.v.map(vertex);
      if (new Set(face).size >= 3) faces.push(face);
    }
    if (points.length < 3 || !faces.length) throw new Error("Kolmioverkkoa ei voitu muodostaa: " + (part.name || part.sourceId));
    part.renderMesh = { points, faces };
  }

  async function exportDragon() {
    if (typeof window.AstralDragonJoints?.exportScene !== "function" ||
        typeof window.AstralDragonJoints?.bindings !== "function" ||
        typeof window.AstralSkin?.fit !== "function" ||
        typeof window.AstralSkin?.polygons !== "function") {
      return { ok: false, errors: ["dragon-source-modules-unavailable"] };
    }
    try {
      let scene = window.AstralDragonJoints.exportScene();
      if (!scene?.ok && scene.errors?.includes("dragon-not-in-scene") && typeof window.astralInsertDragon === "function") {
        if (!window.astralInsertDragon()) return { ok: false, errors: ["dragon-template-insert-failed"] };
        scene = window.AstralDragonJoints.exportScene();
      }
      if (!scene?.ok) return scene || { ok: false, errors: ["dragon-scene-unavailable"] };
      const parts = scene.parts;
      if (!Array.isArray(parts) || parts.length < 50) throw new Error("Aktiivinen lohikäärme ei ole kokonainen.");
      for (const part of parts) makeRenderMesh(part);
      const rig = scene.rig || window.AstralDragonJoints.bindings();
      const module = await import(MODULE_URL);
      const built = module.createDragonCharacterPacket(parts, rig);
      if (!built.ok) return built;
      const saved = module.saveDragonCharacterPacket(window.localStorage, built.packet);
      if (!saved.ok) return saved;
      window.dispatchEvent(new CustomEvent("astral:dragon-character-saved", {
        detail: { schema: module.DRAGON_SCHEMA, parts: saved.parts, bytes: saved.bytes, verified: saved.verified }
      }));
      return { ...saved, schema: module.DRAGON_SCHEMA };
    } catch (error) {
      return { ok: false, errors: [error?.message || "dragon-export-failed"] };
    }
  }

  window.AstralDragonLibraryExport = Object.freeze({ exportDragon });
  function installButton() {
    if (document.getElementById(BUTTON_ID)) return true;
    const host = document.getElementById("k055g-panel") || document.getElementById("k055g-tools") || document.getElementById("k04h-panel");
    if (!host) return false;
    const button = document.createElement("button");
    button.type = "button";
    button.id = BUTTON_ID;
    button.textContent = "Vie lohikäärme hahmokirjastoon";
    button.title = "Tallenna aktiivinen lohikäärme. Jos sitä ei vielä ole taululla, lisää ensin kokonainen mallipohja."
    button.style.cssText = "display:block;max-width:100%;margin:7px 0;padding:8px 11px;border:1px solid #6fae9a;border-radius:9px;background:#174d42;color:#fff;font:700 12px system-ui;white-space:normal";
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Tarkistetaan lohikäärmeen mallia…";
      const result = await exportDragon();
      button.disabled = false;
      if (!result.ok) {
        button.textContent = "Lohikäärmeen tallennus epäonnistui";
        say("Lohikäärmeen vienti epäonnistui: " + (result.errors || []).join(", "));
        return;
      }
      button.textContent = "Lohikäärme tallennettu";
      say("Lohikäärmeen " + result.parts + " osaa tallennettiin ja lukutarkistus onnistui.");
    });
    host.append(button);
    return true;
  }
  const start = () => {
    if (installButton()) return;
    const observer = new MutationObserver(() => {
      if (installButton()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
