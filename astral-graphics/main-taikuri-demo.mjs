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
import {
  buildWizard,
  hatOnHeadOffset,
  sphereFrame,
  lineFrame,
  cloneParts,
  trickMix,
  moveWizard,
  quaternionFromYTo,
} from "./taikuri-logic01.mjs";

const $ = (id) => document.querySelector(id);
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rotY = (p, yaw) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};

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

  const { wizard, hat, rabbit } = buildWizard(model);
  const fingerStart = wizard.length - model.D16W.fingers(wizard).length;
  const hatOffset = hatOnHeadOffset(wizard, hat);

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

  const wizardRoot = new Babylon.TransformNode("wizard", scene);
  const hatRoot = new Babylon.TransformNode("hat", scene);
  hatRoot.parent = wizardRoot;
  hatRoot.position = new Babylon.Vector3(...hatOffset);
  const rabbitRoot = new Babylon.TransformNode("rabbit", scene);
  rabbitRoot.setEnabled(false);

  // --- meshit: pallo ovaaleille, sylinteri 2 pisteen viivoille, putki muille ---
  const wizardMeshes = [];
  wizard.forEach((part, i) => {
    let mesh;
    if (part.shape === "sphere" || part.points.length >= 12) {
      mesh = Babylon.MeshBuilder.CreateSphere("w-" + i, { diameter: 1, segments: 10 }, scene);
      const f = sphereFrame(part.points);
      mesh.scaling = new Babylon.Vector3(f.radii[0] * 2, f.radii[1] * 2, f.radii[2] * 2);
      mesh.rotationQuaternion = new Babylon.Quaternion(...f.quat);
      mesh.position = new Babylon.Vector3(...f.center);
    } else if (part.points.length === 2) {
      const f = lineFrame(part.points);
      mesh = Babylon.MeshBuilder.CreateCylinder("w-" + i, { height: f.length, diameter: (part.width || 0.012) * 2, tessellation: 8 }, scene);
      mesh.rotationQuaternion = new Babylon.Quaternion(...quaternionFromYTo(f.dir));
      mesh.position = new Babylon.Vector3(...f.mid);
    } else {
      mesh = Babylon.MeshBuilder.CreateTube("w-" + i, {
        path: part.points.map((p) => new Babylon.Vector3(...p)),
        radius: (part.width || 0.008) / 2,
        tessellation: 6,
      }, scene);
    }
    mesh.material = material(part.color);
    mesh.parent = wizardRoot;
    wizardMeshes.push({ mesh, part, kind: part.shape === "sphere" || part.points.length >= 12 ? "sphere" : part.points.length === 2 ? "line2" : "tube" });
  });

  hat.forEach((part, i) => {
    let mesh;
    if (part.points.length === 2) {
      const f = lineFrame(part.points);
      mesh = Babylon.MeshBuilder.CreateCylinder("h-" + i, { height: f.length, diameter: (part.width || 0.012) * 2, tessellation: 8 }, scene);
      mesh.rotationQuaternion = new Babylon.Quaternion(...quaternionFromYTo(f.dir));
      mesh.position = new Babylon.Vector3(...f.mid);
    } else {
      mesh = Babylon.MeshBuilder.CreateTube("h-" + i, {
        path: part.points.map((p) => new Babylon.Vector3(...p)),
        radius: (part.width || 0.008) / 2,
        tessellation: 6,
      }, scene);
    }
    mesh.material = material(part.color);
    mesh.parent = hatRoot;
  });

  rabbit.forEach((part, i) => {
    let mesh;
    if (part.shape === "sphere" || part.points.length >= 12) {
      mesh = Babylon.MeshBuilder.CreateSphere("r-" + i, { diameter: 1, segments: 10 }, scene);
      const f = sphereFrame(part.points);
      mesh.scaling = new Babylon.Vector3(f.radii[0] * 2, f.radii[1] * 2, f.radii[2] * 2);
      mesh.rotationQuaternion = new Babylon.Quaternion(...f.quat);
      mesh.position = new Babylon.Vector3(...f.center);
    } else {
      mesh = Babylon.MeshBuilder.CreateTube("r-" + i, {
        path: part.points.map((p) => new Babylon.Vector3(...p)),
        radius: (part.width || 0.008) / 2,
        tessellation: 6,
      }, scene);
    }
    mesh.material = material(part.color);
    mesh.parent = rabbitRoot;
  });

  // --- tila + syöte ---
  let wiz = { x: 0, z: 0, yaw: 0, moving: false };
  let waveT = -1; // <0 = ei heilutusta
  let trickT = -1; // <0 = ei temppua
  let rabbitLand = null; // [x, z] missä pupu jäi maahan
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false };
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space") { waveT = 0; e.preventDefault(); }
    if (e.code === "KeyT") { trickT = 0; rabbitLand = null; }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  if (waveBtn) waveBtn.addEventListener("click", () => { waveT = 0; });
  if (trickBtn) trickBtn.addEventListener("click", () => { trickT = 0; rabbitLand = null; });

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
    wizard: { x: +wiz.x.toFixed(2), z: +wiz.z.toFixed(2), yaw: +wiz.yaw.toFixed(2), moving: wiz.moving },
    waving: waveT >= 0, tricking: trickT >= 0, fps: lastFps, backend,
  });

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
    wiz = moveWizard(wiz, input, dt);

    // Eleet: wave (2.2 s) tai temppu (3.5 s, käsi ylös 'point'-eleellä).
    if (waveT >= 0) waveT += dt;
    if (waveT > 2.2) waveT = -1;
    if (trickT >= 0) trickT += dt;
    if (trickT > 3.5) trickT = -1;
    const live = cloneParts(wizard);
    if (waveT >= 0) model.D16V.pose(live, { clip: "wave" }, waveT);
    else if (trickT >= 0 && trickT < 2.6) model.D16V.pose(live, { clip: "point" }, trickT);
    else model.D16V.pose(live, { clip: "idle" }, now);
    // Sormet seuraavat kämmeniä: johdetaan uudelleen posetetusta mallista.
    const freshFingers = model.D16W.fingers(live);
    for (let i = 0; i < freshFingers.length && fingerStart + i < live.length; i++) {
      live[fingerStart + i] = freshFingers[i];
    }

    // Synkkaa taikurin meshejä posetetusta mallista.
    wizardMeshes.forEach(({ mesh, kind }, i) => {
      const part = live[i];
      if (!part) return;
      if (kind === "sphere") {
        const f = sphereFrame(part.points);
        mesh.position = new Babylon.Vector3(...f.center);
        mesh.rotationQuaternion = new Babylon.Quaternion(...f.quat);
      } else if (kind === "line2") {
        const f = lineFrame(part.points);
        mesh.position = new Babylon.Vector3(...f.mid);
        mesh.rotationQuaternion = new Babylon.Quaternion(...quaternionFromYTo(f.dir));
      }
      // putket (ketju, säteet) ovat staattisia vartalon suhteen: ei synkkaa.
    });

    // Taikurin juuri: paikka + suunta + kävelyn pomppu.
    wizardRoot.position = new Babylon.Vector3(wiz.x, wiz.moving ? Math.abs(Math.sin(now * 9)) * 0.04 : 0, wiz.z);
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
      if (mix.done) rabbitLand = target;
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

    scene.render();
    if (frameCount % 30 === 0) {
      lastFps = Math.round(engine.getFps());
      status.textContent = `Taikuri · ${lastFps} FPS (${backend}) · x ${wiz.x.toFixed(1)} z ${wiz.z.toFixed(1)}${waveT >= 0 ? " · heiluttaa" : ""}${trickT >= 0 ? " · hattutemppu" : ""}`;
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
