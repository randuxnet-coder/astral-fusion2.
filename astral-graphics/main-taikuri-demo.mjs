/**
 * Taikurin pelattava 3D-esikatselu (koko ruutu, ei Liitutaulua).
 *
 * Koko ruudun Babylon-näkymä, jossa taikuri on pelattava hahmo:
 * liiku (WASD / nuolet / joystick), kamera seuraa ja kiertää vedolla,
 * "Heilauta sauvaa" tekee D16V-wave-eleen (sauva nousee käteen) ja
 * "Hattutemppu" tekee hattutempun (hattu käteen, pupu hatusta maahan,
 * hattu takaisin päähän).
 *
 * Malli tulee Astralin omista mallimoduuleista (board-source, ladattu
 * klassisina skripteinä HTML:ssä): magician + D16ZB + D16W + hattu +
 * pupu. Renderöinti: ovaali -> pallo (skaala + kvaternio pisteistä),
 * 2 pisteen viiva -> sylinteri, monipisteviiva -> putki.
 * Puhdas logiikka on astral-graphics/taikuri-logic01.mjs.
 */
import { Babylon } from "./BabylonRuntime.mjs";
import { createWizardRenderer } from "./taikuri-render01.mjs";
import {
  cloneParts,
  trickMix,
  moveWizard,
  walkPose,
  idlePose,
  gripFingers,
} from "./taikuri-logic01.mjs";
import {
  TAIKURI30_ID,
  TAIKURI30_START,
  buildTaikuri30,
  spellMix,
  wandToHand,
  recenterWandDecorations,
  bowPose,
  bowAngle,
  victoryPose,
  ripaskaPose,
  gripFingers30,
  taikuri30Step,
  saveTaikuri30,
  loadTaikuri30,
} from "./taikuri-3-0-logic01.mjs";

const $ = (id) => document.querySelector(id);
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rotY = (p, yaw) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};

/** Tähtikipinä loitsuun: litteä 5-sakarainen tähti (billboard).
 *  Rakennetaan suoraan kolmioista (VertexData-viuhka keskipisteestä):
 *  MeshBuilder.CreatePolygon tarvitsee earcut-kirjaston, joka ei ole
 *  paketissa — se kaatoi koko sivun käynnistyksen (2026-12-23). */
function buildSpark(Babylon, scene) {
  const positions = [0, 0, 0];
  const indices = [];
  const normals = [0, 0, 1];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.13 : 0.055;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    positions.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    normals.push(0, 0, 1);
    indices.push(0, 1 + i, 1 + ((i + 1) % 10));
  }
  const vd = new Babylon.VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  const star = new Babylon.Mesh("spark", scene);
  vd.applyToMesh(star);
  const mat = new Babylon.StandardMaterial("spark-mat", scene);
  mat.diffuseColor = new Babylon.Color3(1, 0.85, 0.3);
  mat.emissiveColor = new Babylon.Color3(1, 0.8, 0.25);
  mat.specularColor = new Babylon.Color3(0, 0, 0);
  mat.backFaceCulling = false; // vastaa aiempaa DOUBLESIDEa
  star.material = mat;
  star.billboardMode = Babylon.Mesh.BILLBOARDMODE_ALL;
  star.setEnabled(false);
  return star;
}

/** Kristallihehku 3.0:n loitsuun: hehkuva sininen oktaedri sauvan
 *  kärjessä (referenssimallin sauvan hehkuva kristalli).
 *  Tähtikipinä ei näkynyt yhdessäkään loitsuhetken kuvakaappauksessa
 *  (2026-12-23) — kristalli on se, minkä on pakko näkyä. */
function buildCrystalGlow(Babylon, scene) {
  const glow = Babylon.MeshBuilder.CreatePolyhedron("crystal-glow", { type: 1, size: 0.09 }, scene);
  const mat = new Babylon.StandardMaterial("crystal-glow-mat", scene);
  mat.diffuseColor = new Babylon.Color3(0.31, 0.64, 0.91);
  mat.emissiveColor = new Babylon.Color3(0.2, 0.5, 1);
  mat.specularColor = new Babylon.Color3(0, 0, 0);
  mat.alpha = 0.9;
  glow.material = mat;
  glow.isPickable = false;
  glow.setEnabled(false);
  return glow;
}

async function createEngine(canvas) {
  const preferWebGPU = new URLSearchParams(window.location.search).get("backend") !== "webgl2";
  if (preferWebGPU) {
    try {
      const engine = new Babylon.WebGPUEngine(canvas);
      await engine.initAsync();
      return { engine, backend: "WEBGPU" };
    } catch (e) { /* WebGPU ei käytettävissä, pudotaan WebGL2:een */ }
  }
  return { engine: new Babylon.Engine(canvas, true), backend: "WEBGL2" };
}

async function mount() {
  const canvas = $("#renderCanvas");
  const status = $("#status");
  const errorBox = $("#error");
  const waveBtn = $("#waveBtn");
  const trickBtn = $("#trickBtn");
  if (!canvas || !status || !errorBox) return;

  const model = {
    A08a: window.AstralAttachmentD08a,
    D16ZB: window.AstralMagicianModelD16ZB,
    D16W: window.AstralMagicianHandsD16W,
    D16V: window.AstralMagicianD16V,
    City: window.AstralCity,
  };
  if (!model.A08a || !model.D16ZB || !model.D16W || !model.D16V || !model.City) {
    errorBox.textContent = "Taikurin malli ei latautunut (mallitiedosto puuttuu).";
    return;
  }

  const { engine, backend } = await createEngine(canvas);
  const scene = new Babylon.Scene(engine);
  scene.clearColor = new Babylon.Color4(0.62, 0.78, 0.9, 1);

  const camera = new Babylon.ArcRotateCamera("cam", -Math.PI / 2, 1.05, 4.5, new Babylon.Vector3(0, 1.1, 0), scene);
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 2.5;
  camera.upperRadiusLimit = 12;
  camera.lowerBetaLimit = 0.2;
  camera.upperBetaLimit = 1.45;

  const hemi = new Babylon.HemisphericLight("hemi", new Babylon.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.9;
  const sun = new Babylon.DirectionalLight("sun", new Babylon.Vector3(-0.5, -1, -0.3), scene);
  sun.intensity = 0.7;

  const ground = Babylon.MeshBuilder.CreateGround("ground", { width: 80, height: 80 }, scene);
  const groundMat = new Babylon.StandardMaterial("ground-mat", scene);
  groundMat.diffuseColor = Babylon.Color3.FromHexString("#6f9e5f");
  groundMat.specularColor = new Babylon.Color3(0, 0, 0);
  ground.material = groundMat;

  const matCache = new Map();
  function material(color) {
    const key = color || "#888888";
    if (!matCache.has(key)) {
      const m = new Babylon.StandardMaterial("mat-" + matCache.size, scene);
      m.diffuseColor = Babylon.Color3.FromHexString(key);
      m.specularColor = new Babylon.Color3(0, 0, 0);
      matCache.set(key, m);
    }
    return matCache.get(key);
  }

  // Taikurin meshejä (jaettu renderöijä, myös Senaatintorin kartassa).
  // Kaksi hahmoa samassa näkymässä (V1 + Taikuri 3.0): molemmat
  // rakennetaan kerran, vain aktiivinen näytetään — vaihto on
  // välitön eikä vaadi meshien purkua/uudelleenrakennusta.
  const rendererV1 = createWizardRenderer(Babylon, scene, model, material);
  const parts30 = buildTaikuri30(model);
  const renderer30 = createWizardRenderer(Babylon, scene, model, material, parts30.wizard, { hatRing: true });
  // Tähtikipinä loitsuun (3.0): litteä 5-sakarainen tähti, joka
  // katsoo aina kameraan (billboard), näkyy vain osoituksen aikana.
  const spark = buildSpark(Babylon, scene);
  const sparkLight = new Babylon.PointLight("spark-light", new Babylon.Vector3(0, 1, 0), scene);
  sparkLight.diffuse = new Babylon.Color3(1, 0.85, 0.4);
  sparkLight.intensity = 0;
  sparkLight.range = 3;
  // Kristallihehku sauvan kärkeen (loitsun luettava visuaali).
  const crystalGlow = buildCrystalGlow(Babylon, scene);
  const crystalLight = new Babylon.PointLight("crystal-light", new Babylon.Vector3(0, 1, 0), scene);
  crystalLight.diffuse = new Babylon.Color3(0.3, 0.6, 1);
  crystalLight.intensity = 0;
  crystalLight.range = 3;
  let renderer = rendererV1;
  let wizardRoot = renderer.root;
  let hatRoot = renderer.hatRoot;
  let rabbitRoot = renderer.rabbitRoot;
  let hatOffset = renderer.hatOffset;
  let fingerStart = renderer.fingerStart;
  let wizard = renderer.wizard;

  // --- hahmon valinta + tallennus (Taikuri 3.0) ---
  let character = "taikuri";
  let s30 = { x: TAIKURI30_START.x, z: TAIKURI30_START.z, yaw: Math.PI, y: 0, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  let spellsCast = 0, emotesUsed = 0;
  const saved30 = loadTaikuri30(window.localStorage);
  if (saved30) {
    s30.x = saved30.x; s30.z = saved30.z; s30.yaw = saved30.yaw;
    spellsCast = saved30.spells; emotesUsed = saved30.emotes;
    character = TAIKURI30_ID; // tallennus säilyy uudelleenlatauksessa
  }
  let lastSave = 0;
  function saveProgress() {
    if (character !== TAIKURI30_ID) return;
    saveTaikuri30(window.localStorage, { x: s30.x, z: s30.z, yaw: s30.yaw, spells: spellsCast, emotes: emotesUsed });
  }
  function updateActionButtons() {
    const is30 = character === TAIKURI30_ID;
    const show = (id, visible) => { const b = document.querySelector(id); if (b) b.style.display = visible ? "" : "none"; };
    show("#waveBtn", !is30); show("#trickBtn", !is30);
    show("#jumpBtn", is30); show("#spellBtn", is30);
    show("#bowBtn", is30); show("#victoryBtn", is30); show("#ripaskaBtn", is30);
    const v1 = document.querySelector("#charV1Btn"), v30 = document.querySelector("#char30Btn");
    if (v1) v1.style.opacity = is30 ? 0.55 : 1;
    if (v30) v30.style.opacity = is30 ? 1 : 0.55;
  }
  function setCharacter(id) {
    const is30 = id === TAIKURI30_ID;
    character = is30 ? TAIKURI30_ID : "taikuri";
    rendererV1.root.setEnabled(!is30);
    rendererV1.hatRoot.setEnabled(!is30);
    rendererV1.rabbitRoot.setEnabled(!is30 && !!rabbitLand);
    renderer30.root.setEnabled(is30);
    renderer30.hatRoot.setEnabled(is30);
    renderer30.rabbitRoot.setEnabled(false);
    renderer = is30 ? renderer30 : rendererV1;
    wizardRoot = renderer.root;
    hatRoot = renderer.hatRoot;
    rabbitRoot = renderer.rabbitRoot;
    hatOffset = renderer.hatOffset;
    fingerStart = renderer.fingerStart;
    wizard = renderer.wizard;
    if (is30) { wiz.x = s30.x; wiz.z = s30.z; wiz.yaw = s30.yaw; }
    updateActionButtons();
    saveProgress();
  }

  // --- tila + syöte ---
  let wiz = { x: 0, z: 0, yaw: 0, moving: false };
  let waveT = -1; // <0 = ei heilutusta
  let trickT = -1; // <0 = ei temppua
  let rabbitLand = null; // [x, z] missä pupu jäi maahan
  // Taikuri 3.0:n syötepyynnöt (tilakone kuluttaa ne ruudulla).
  let jumpReq = false, spellReq = false, bowReq = false, victoryReq = false, ripaskaReq = false;
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false };
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (character === TAIKURI30_ID) {
      // 3.0: Välilyönti = hyppy, L = loitsu, B = kumarrus,
      // V = voitontanssi, R = ripaska, Shift = juoksu.
      if (e.code === "Space") { jumpReq = true; e.preventDefault(); }
      if (e.code === "KeyL") spellReq = true;
      if (e.code === "KeyB") bowReq = true;
      if (e.code === "KeyV") victoryReq = true;
      if (e.code === "KeyR") ripaskaReq = true;
    } else {
      if (e.code === "Space") { waveT = 0; e.preventDefault(); }
      if (e.code === "KeyT") { trickT = 0; rabbitLand = null; }
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("pagehide", () => saveProgress());
  if (waveBtn) waveBtn.addEventListener("click", () => { waveT = 0; });
  if (trickBtn) trickBtn.addEventListener("click", () => { trickT = 0; rabbitLand = null; });
  const jumpBtn = $("#jumpBtn"), spellBtn = $("#spellBtn");
  const bowBtn = $("#bowBtn"), victoryBtn = $("#victoryBtn"), ripaskaBtn = $("#ripaskaBtn");
  if (jumpBtn) jumpBtn.addEventListener("click", () => { jumpReq = true; });
  if (spellBtn) spellBtn.addEventListener("click", () => { spellReq = true; });
  if (bowBtn) bowBtn.addEventListener("click", () => { bowReq = true; });
  if (victoryBtn) victoryBtn.addEventListener("click", () => { victoryReq = true; });
  if (ripaskaBtn) ripaskaBtn.addEventListener("click", () => { ripaskaReq = true; });
  const charV1Btn = $("#charV1Btn"), char30Btn = $("#char30Btn");
  if (charV1Btn) charV1Btn.addEventListener("click", () => setCharacter("taikuri"));
  if (char30Btn) char30Btn.addEventListener("click", () => setCharacter(TAIKURI30_ID));

  const stick = $("#stick"), knob = $("#knob");
  if (stick && knob) {
    const setKnob = () => { knob.style.transform = `translate(${joy.x * 34}px, ${joy.y * 34}px)`; };
    const update = (e) => {
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      joy.x = dx; joy.y = dy;
      setKnob();
    };
    stick.addEventListener("pointerdown", (e) => { joy.active = true; stick.setPointerCapture(e.pointerId); update(e); });
    stick.addEventListener("pointermove", (e) => { if (joy.active) update(e); });
    const end = () => { joy.active = false; joy.x = 0; joy.y = 0; setKnob(); };
    stick.addEventListener("pointerup", end);
    stick.addEventListener("pointercancel", end);
  }

  const byName = (parts, name) => parts.find((p) => p.name === name);
  let lastFps = 0, frameCount = 0;
  const start = performance.now();

  window.AstralTaikuriDiag = () => ({
    character,
    wizard: { x: +wiz.x.toFixed(2), z: +wiz.z.toFixed(2), yaw: +wiz.yaw.toFixed(2), moving: wiz.moving },
    action30: wiz.action30 || null,
    airborne30: s30.airborne,
    spells: spellsCast, emotes: emotesUsed,
    waving: waveT >= 0, tricking: trickT >= 0, fps: lastFps, backend,
  });

  // Alkuhahmo: tallennuksesta 3.0, muuten V1.
  setCharacter(character);

  engine.runRenderLoop(() => {
    const now = (performance.now() - start) / 1000;
    const dt = Math.min(0.05, engine.getDeltaTime() / 1000 || 0.016);
    frameCount += 1;

    // Kameraan suhteellinen liike (eteen = kamerasta poispäin).
    const camDir = camera.getTarget().subtract(camera.position);
    const fwd = [camDir.x, 0, camDir.z];
    const fl = Math.hypot(fwd[0], fwd[2]) || 1;
    fwd[0] /= fl; fwd[2] /= fl;
    const right = [-fwd[2], 0, fwd[0]];
    let ix = 0, iz = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iz += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iz -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (joy.active) { ix += joy.x; iz += -joy.y; }
    const input = { x: fwd[0] * iz + right[0] * ix, z: fwd[2] * iz + right[2] * ix };
    if (character === TAIKURI30_ID) {
      // --- Taikuri 3.0: tilakone (kävely/juoksu/hyppy/loitsu/emotet) ---
      const runKey = keys.has("ShiftLeft") || keys.has("ShiftRight");
      const runJoy = joy.active && Math.hypot(joy.x, joy.y) > 0.9;
      let actionReq = null;
      if (spellReq) { actionReq = "spell"; spellReq = false; }
      else if (bowReq) { actionReq = "bow"; bowReq = false; }
      else if (victoryReq) { actionReq = "victory"; victoryReq = false; }
      else if (ripaskaReq) { actionReq = "ripaska"; ripaskaReq = false; }
      const prevAction = s30.action?.kind || null;
      s30 = taikuri30Step(s30, { move: input, run: runKey || runJoy, jump: jumpReq, action: actionReq }, dt, { groundY: 0, colliders: [] });
      jumpReq = false;
      if (prevAction !== "spell" && s30.action?.kind === "spell") spellsCast++;
      if (prevAction !== s30.action?.kind && s30.action && s30.action.kind !== "spell") emotesUsed++;
      if (now - lastSave > 5) { saveProgress(); lastSave = now; }
      const live = cloneParts(wizard);
      const a = s30.action;
      let bowTilt = 0;
      let sparkK = 0;
      if (a?.kind === "spell") {
        const mix = spellMix(a.t);
        model.D16V.pose(live, { clip: "point" }, a.t);
        wandToHand(live, mix.draw * (1 - mix.back));
        if (mix.point) gripFingers30(live, "Oikea", 1);
        sparkK = mix.spark;
      } else if (a?.kind === "bow") {
        model.D16V.pose(live, { clip: "idle" }, now);
        idlePose(live);
        bowPose(live, a.t / 1.2);
        bowTilt = bowAngle(a.t / 1.2);
      } else if (a?.kind === "victory") {
        model.D16V.pose(live, { clip: "idle" }, now);
        idlePose(live);
        victoryPose(live, a.t / 2.0);
      } else if (a?.kind === "ripaska") {
        model.D16V.pose(live, { clip: "idle" }, now);
        idlePose(live);
        ripaskaPose(live, a.t / 2.4);
      } else {
        model.D16V.pose(live, { clip: "idle" }, now);
        idlePose(live);
      }
      if ((s30.walkAmp || 0) > 0.01) walkPose(live, s30.walkPhase || 0, s30.walkAmp || 0);
      const freshFingers = model.D16W.fingers(live);
      for (let i = 0; i < freshFingers.length && fingerStart + i < live.length; i++) {
        live[fingerStart + i] = freshFingers[i];
      }
      if (a?.kind === "spell" && spellMix(a.t).point) gripFingers30(live, "Oikea", 1);
      renderer.sync(live);
      const bounce = (s30.walkAmp || 0) > 0.01 ? Math.abs(Math.sin(s30.walkPhase || 0)) * 0.04 * (s30.walkAmp || 0) : 0;
      wizardRoot.position = new Babylon.Vector3(s30.x, s30.y + bounce, s30.z);
      wizardRoot.rotation = new Babylon.Vector3(0, s30.yaw, 0);
      hatRoot.position = new Babylon.Vector3(...hatOffset);
      hatRoot.rotation = new Babylon.Vector3(bowTilt * Math.PI / 180, 0, 0);
      if (sparkK > 0.01) {
        const wand = byName(live, "Taikurin sauva");
        const tip = wand?.points?.[1];
        if (tip) {
          const local = rotY(tip, s30.yaw);
          const world = [local[0] + s30.x, local[1] + s30.y + bounce, local[2] + s30.z];
          spark.setEnabled(true);
          spark.position = new Babylon.Vector3(...world);
          spark.scaling = new Babylon.Vector3(sparkK, sparkK, sparkK);
          sparkLight.position = new Babylon.Vector3(...world);
          sparkLight.intensity = 2 * sparkK;
          // Kristallihehku samaan paikkaan: sininen oktaedri, joka
          // kasvaa osoituksen aikana (0,7–1,6×), + sininen valo.
          const g = 0.7 + 0.9 * sparkK;
          crystalGlow.setEnabled(true);
          crystalGlow.position = new Babylon.Vector3(...world);
          crystalGlow.scaling = new Babylon.Vector3(g, g, g);
          crystalLight.position = new Babylon.Vector3(...world);
          crystalLight.intensity = 3 * sparkK;
        }
      } else {
        spark.setEnabled(false);
        sparkLight.intensity = 0;
        crystalGlow.setEnabled(false);
        crystalLight.intensity = 0;
      }
      const desired = new Babylon.Vector3(s30.x, s30.y + 1.1, s30.z);
      camera.target = Babylon.Vector3.Lerp(camera.target, desired, 0.15);
      wiz.x = s30.x; wiz.z = s30.z; wiz.yaw = s30.yaw;
      wiz.moving = s30.moving;
      wiz.action30 = a?.kind || (s30.airborne ? "hyppy" : "");
    } else {
    const bx = wiz.x, bz = wiz.z;
    wiz = moveWizard(wiz, input, dt);
    // Kävelyanimaation vaihe matkan mukaan, amplitudi nopeuden mukaan
    // (joystickin veto) — kuten kartalla.
    const walked = Math.hypot(wiz.x - bx, wiz.z - bz);
    wiz.walkPhase = (wiz.walkPhase || 0) + walked / 0.6 * Math.PI;
    const targetAmp = wiz.moving ? Math.min(1, Math.hypot(input.x, input.z)) : 0;
    wiz.walkAmp = (wiz.walkAmp || 0) + (targetAmp - (wiz.walkAmp || 0)) * Math.min(1, dt * 8);

    // Eleet: wave (2.2 s) tai temppu (3.5 s, käsi ylös 'point'-eleellä).
    if (waveT >= 0) waveT += dt;
    if (waveT > 2.2) waveT = -1;
    if (trickT >= 0) trickT += dt;
    if (trickT > 3.5) trickT = -1;
    const live = cloneParts(wizard);
    // Sormiote hatulle: hattu on kädessä sen verran kuin
    // hatToHand-vaihe on edennyt (sama kerroin kuin hatun paikalla).
    let hatGrip = 0;
    if (waveT >= 0) model.D16V.pose(live, { clip: "wave" }, waveT);
    else if (trickT >= 0 && trickT < 2.6) {
      model.D16V.pose(live, { clip: "point" }, trickT);
      const mix = trickMix(trickT);
      hatGrip = mix.hatToHand * (1 - mix.hatBack);
    } else {
      model.D16V.pose(live, { clip: "idle" }, now);
      idlePose(live); // rento normaaliasento — ei laatikon kantoa (Mika 2026-12-19)
    }
    // Kävelyanimaatio: askeleet + käsien vastatahti.
    if ((wiz.walkAmp || 0) > 0.01) walkPose(live, wiz.walkPhase || 0, wiz.walkAmp || 0);
    // Sormet seuraavat kämmeniä: johdetaan uudelleen posetetusta mallista.
    const freshFingers = model.D16W.fingers(live);
    for (let i = 0; i < freshFingers.length && fingerStart + i < live.length; i++) {
      live[fingerStart + i] = freshFingers[i];
    }
    // Sormiotteet (Mika 2026-12-19): sauva heilautuksessa ja hattu
    // tempussa (oikea käsi puristaa esineen ympärille).
    if (waveT >= 0) gripFingers(live, "Oikea", 1);
    if (hatGrip > 0) gripFingers(live, "Oikea", hatGrip);
    // Sauvan koristeet takaisin sauvan akselille (kuten kartalla):
    // V1:llä ei ole wandT-osia, joten ei vaikutusta — kutsu pitää
    // demot yhtenäisinä, jos V1 saa joskus sauvan koristeita.
    recenterWandDecorations(live);

    // Synkkaa taikurin meshejä posetetusta mallista.
    renderer.sync(live);

    // Taikurin juuri: paikka + suunta + kävelyn pomppu (vaiheen mukaan).
    wizardRoot.position = new Babylon.Vector3(wiz.x, (wiz.walkAmp || 0) > 0.01 ? Math.abs(Math.sin(wiz.walkPhase || 0)) * 0.04 * (wiz.walkAmp || 0) : 0, wiz.z);
    wizardRoot.rotation = new Babylon.Vector3(0, wiz.yaw, 0);

    // Hattu: päässä, kädessä tai matkalla (temppu).
    const palm = byName(live, "Oikea kämmen");
    const palmC = palm ? palm.points.reduce((s, p) => s.map((v, i) => v + p[i] / palm.points.length), [0, 0, 0]) : hatOffset;
    if (trickT >= 0) {
      const mix = trickMix(trickT);
      const k = mix.hatToHand * (1 - mix.hatBack);
      const pos = lerp3(hatOffset, palmC, k);
      hatRoot.position = new Babylon.Vector3(...pos);
    } else {
      hatRoot.position = new Babylon.Vector3(...hatOffset);
    }

    // Pupu: piilossa, hatusta, hyppy maahan, jää maahan.
    if (trickT >= 0) {
      const mix = trickMix(trickT);
      const hatWorld = rotY(hatRoot.position.asArray(), wiz.yaw).map((v, i) => v + [wiz.x, 0, wiz.z][i]);
      const fwdW = [Math.sin(wiz.yaw), 0, Math.cos(wiz.yaw)];
      const target = [wiz.x + fwdW[0] * 1.3, 0, wiz.z + fwdW[2] * 1.3];
      rabbitRoot.setEnabled(mix.rabbitOut > 0.01);
      const s = Math.max(0.01, mix.rabbitOut);
      rabbitRoot.scaling = new Babylon.Vector3(s, s, s);
      const u = mix.rabbitHop;
      const pos = lerp3(hatWorld, target, u);
      pos[1] = lerp(hatWorld[1], 0, u) + 0.5 * 4 * u * (1 - u);
      rabbitRoot.position = new Babylon.Vector3(...pos);
      // Pupu jää maahan heti kun hyppy on valmis (u = 1) — ei vasta
      // tempun lopussa, sillä viimeinen kehys voi jäädä väliin kun
      // trickT nollataan.
      if (mix.rabbitHop >= 1 || mix.done) rabbitLand = target;
    } else if (rabbitLand) {
      rabbitRoot.setEnabled(true);
      rabbitRoot.scaling = new Babylon.Vector3(1, 1, 1);
      rabbitRoot.position = new Babylon.Vector3(rabbitLand[0], 0, rabbitLand[2]);
    } else {
      rabbitRoot.setEnabled(false);
    }

    // Kamera seuraa taikuria.
    const desired = new Babylon.Vector3(wiz.x, 1.1, wiz.z);
    camera.target = Babylon.Vector3.Lerp(camera.target, desired, 0.15);
    }

    scene.render();
    if (frameCount % 30 === 0) {
      lastFps = Math.round(engine.getFps());
      const name = character === TAIKURI30_ID ? "Taikuri 3.0" : "Taikuri";
      const extra = character === TAIKURI30_ID
        ? (wiz.action30 ? ` · ${wiz.action30}` : "")
        : `${waveT >= 0 ? " · heiluttaa" : ""}${trickT >= 0 ? " · hattutemppu" : ""}`;
      status.textContent = `${name} · ${lastFps} FPS (${backend}) · x ${wiz.x.toFixed(1)} z ${wiz.z.toFixed(1)}${extra}`;
    }
  });

  window.addEventListener("resize", () => engine.resize());
  status.textContent = `Taikuri valmis (${backend}). Liiku WASD/nuolet/joystick, heilauta sauvaa, tee hattutemppu.`;
}

if (typeof document !== "undefined" && document.querySelector?.("#renderCanvas")) {
  mount().catch((e) => {
    const errorBox = document.querySelector("#error");
    if (errorBox) errorBox.textContent = "Taikurin esikatselu ei käynnistynyt: " + (e?.message || e);
  });
}
