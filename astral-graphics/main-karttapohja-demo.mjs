/**
 * Senaatintori-karttapohjan demotestaus (vaihe 1).
 *
 * Koko ruudun 3D-näkymä PR #88:n kirjastosta + apuikkuna samasta
 * kartasta ylhäältä. Ei peliä, ei hahmoja, ei Seikka-liitosta.
 *
 * Esitystapa (vaihe 1, ei lopullinen valinta): Babylon Chase-demon
 * infrastruktuurilla (AstralGraphicsCore + SenaatintoriGraphicsScene),
 * koska se on ainoa jo pilviselaimessa todistettu koko ruudun esitys
 * (kamera, FPS, lohkotus, maan valo). Kirjasto syötetään siihen
 * uudella puhtaalla adapterilla (games/senatintori-karttapohja-
 * adapter01.mjs: väri/lohkoryhmitellyt erät, #99:n rakenne mallina).
 * Liitutaulun board ja Babylon-ydin jäävät vertailuun vaiheeseen 2.
 *
 * Vuorokauden valaistus (korjauskierros 5, 2026-12-16): auringon
 * asento/väri, taivas ja ympäristön valo seuraavat kellonaikaa
 * (games/senatintori-day-night01.mjs, ydin
 * astral-day-night-weather01.mjs); apuikkunassa on aikaohjaimet
 * (liukusäädin + esiasetukset + automaattinen kierto), ja yöllä
 * syttyvät 283 hehkupistettä (yksi oktaedrierä) + ikkuna- ja
 * valolajien emissiivi. Maan emissiivinen pohja himmenee yöllä.
 *
 * Kellotaulu (korjauskierros 6, 2026-12-16): tuomiokirkon
 * kellon viisarit ovat dynaamisia meshejä, jotka seuraavat
 * KOHTAUKSEN kellonaikaa (sama tunti kuin auringolla ja
 * taivaalla) — eivät seinäkelloa, jotta kello ja valaistus
 * eivät ole eri mieltä. Aika elää 0,25 h ruudukolla, joten
 * liukusäätimen näyttö, nuppi ja viisarit ovat aina samaa
 * mieltä; kierto etenee 1 s välein 0,25 h.
 */
import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { chunkLodDistance, lodForDistance } from "./SenaatintoriChunks.mjs";
import { groundEmissiveColor } from "./SenaatintoriGroundLight.mjs";
import { buildGlowPointMeshData, clockBacklightEmissive, createSenatintoriDayNight, senatintoriGlowPoints } from "../games/senatintori-day-night01.mjs";
import { createKarttapohjaBatches, karttapohjaMaterialSpec, resetKarttapohjaCamera, SENATINTORI_CLOCK_HANDS, clockFaceFrame, clockHandAngles, clockHandWorldDirection } from "../games/senatintori-karttapohja-adapter01.mjs";
import { drawChurchFacadeTexture, drawCobbleTexture, drawCopperTexture, drawFacadeTexture, drawGraniteTexture, drawRoofTexture, drawSlabTexture, drawTerraceTexture, SENATINTORI_TEXTURE_TILES } from "../games/senatintori-textures01.mjs";
import { frameKarttapohjaStart } from "../games/senatintori-framing01.mjs";
import { createSenatintoriKarttapohjaMap, KARTTAPOHJA_OBSERVATORY_URL } from "../games/senatintori-karttapohja-map01.mjs";
import { LOOP_LENGTH, LOOP_STOPS, createTramRun, positionAt } from "../games/senatintori-ratikka-silmukka01.mjs";
import { createVaunu, DOOR_LEAF_SLIDE_M } from "../games/senatintori-ratikka-vaunu01.mjs";

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");
if (!canvas || !status || !errorBox) throw new Error("Karttapohja-testin HTML-rakenne puuttuu.");

const VIEWS = {
  // Space-mallin "Torin keskeltä" (center), Astral-koordinaatteina
  // (Astral z = -Space z): Space (13, 2.2, 12) -> (-14, 7, -6).
  // Aiempi (0, 10, 62) oli rakennuksen city:south:middle:body sisällä.
  square: { label: "Torin keskeltä", position: [13, 2.2, -12], target: [-14, 7, 6] },
  church: { label: "Kirkolta", position: [45, 28, 35], target: [-16, 18, -72] },
  top: { label: "Ylhäältä", position: [0, 265, 5], target: [0, 0, -5] },
};

let core = null;
let runtime = null;
let detachLifecycle = null;
let scene = null;
let mapWindow = null;
let lastFps = 0;

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU = requestedBackend !== "webgl2";
  const { world, batched, summary } = createKarttapohjaBatches();
  const framing = frameKarttapohjaStart(world);
  const chunkBounds = new Map(world.chunks().map((c) => [c.id, c.bounds]));
  const loading = world.loading();
  let backendDetails = "";

  core = await createAstralGraphicsCore({
    canvas,
    babylon: Babylon,
    preferWebGPU,
    onFrame: ({ fps, frameCount }) => {
      lastFps = fps;
      if (frameCount % 30 === 0) {
        // Lohkonäkyvyys myös vapaalla kiertämisellä, ei vain
        // näkymänapeista (applyChunkVisibility on määritelty alempana,
        // mutta onFrame käynnistyy vasta core.start():ssa).
        try { applyChunkVisibility(); } catch { /* kamera ei vielä valmis */ }
        const visible = scene?.meshes.filter((m) => m.isEnabled?.() && m.metadata?.astral?.karttapohja).length ?? 0;
        status.textContent = `${backendDetails} · ${Math.round(fps)} FPS · ${summary.meshCount} erää / ${summary.triangleCount} kolmiota · näkyvissä ${visible} erää · lohkot ${world.chunks().length} · aloituskehystys ${framing.candidateId} (${framing.visible}/${framing.total} maamerkkiä)`;
      }
    },
    onError: (error, meta) => {
      console.error("Astral karttapohja core", meta.phase, error);
      errorBox.textContent = `Grafiikkamoottorin toiminta keskeytyi: ${error.message || error}`;
    },
  });

  scene = core.createScene({
    id: "senatintori-karttapohja",
    clearColor: new Babylon.Color4(0.706, 0.737, 0.765, 1),
  });
  // Korjauskierros 8: kirjasto on oikeakätinen (x itä, y ylös,
  // z etelä), mutta Babylon renderöi oletuksena vasenkätisenä —
  // ilman tätä koko 3D-näkymä on peilikuva datasta (itä
  // vasemmalla, BAR lukee RAB, tuntiviisari väärin). Asetus
  // ennen kuin yhtään meshiä luodaan; muuta ei tarvitse
  // muuttaa (ei BAR-geometriaa, ei viisareita, ei dataa).
  scene.useRightHandedSystem = true;
  runtime = createSenaatintoriGraphicsScene(Babylon, core.engine, canvas, scene);
  // Karttapohjan mitat (330×290 m) vaativat laajemmat rajat kuin
  // Chase-demon lohikäärmenäkymä: aloituskamera on ~226 m päässä,
  // ja sumu ei saa haalistaa kauemmaista reunaa.
  runtime.camera.upperRadiusLimit = 300;
  runtime.camera.lowerBetaLimit = 0.02;
  scene.fogStart = 350;
  scene.fogEnd = 800;

  const bucketMeshes = [];
  // Tekstuurit (korjauskierros kohta 4, kirkon kuviot
  // korjauskierros 3): yksi DynamicTexture lajia + seinäväriä
  // kohti (julkisivun tausta on erän väri), välimuistissa —
  // ei yhtä tekstuuria / erä.
  const textureCache = new Map();
  function bucketTexture(mountScene, bucket) {
    if (!bucket.texture) return null;
    // Julkisivut ja katot avaimoidaan värillä (tausta on erän väri);
    // muut lajit ovat yksivärisiä laattoja.
    const key = (bucket.texture === "facade" || bucket.texture === "church-facade" || bucket.texture === "roof")
      ? `${bucket.texture}:${bucket.colorHex}` : bucket.texture;
    let tex = textureCache.get(key);
    if (tex) return tex;
    const spec = bucket.texture === "cobble" ? SENATINTORI_TEXTURE_TILES.cobble
      : bucket.texture === "slab" ? SENATINTORI_TEXTURE_TILES.slab
      : bucket.texture === "terrace" ? SENATINTORI_TEXTURE_TILES.terrace
      : bucket.texture === "church-facade" ? SENATINTORI_TEXTURE_TILES["church-facade"]
      : bucket.texture === "copper" ? SENATINTORI_TEXTURE_TILES.copper
      : bucket.texture === "granite" ? SENATINTORI_TEXTURE_TILES.granite
      : bucket.texture === "roof" ? SENATINTORI_TEXTURE_TILES.roof
      : SENATINTORI_TEXTURE_TILES.facade;
    tex = new Babylon.DynamicTexture(`karttapohja-tex-${key}`, { width: spec.width, height: spec.height }, mountScene, false);
    const ctx = tex.getContext();
    if (bucket.texture === "cobble") drawCobbleTexture(ctx, {});
    else if (bucket.texture === "slab") drawSlabTexture(ctx, {});
    else if (bucket.texture === "terrace") drawTerraceTexture(ctx, {});
    else if (bucket.texture === "church-facade") drawChurchFacadeTexture(ctx, { wallColor: bucket.colorHex });
    else if (bucket.texture === "copper") drawCopperTexture(ctx, {});
    else if (bucket.texture === "granite") drawGraniteTexture(ctx, {});
    else if (bucket.texture === "roof") drawRoofTexture(ctx, { baseColor: bucket.colorHex });
    else drawFacadeTexture(ctx, { wallColor: bucket.colorHex });
    tex.update();
    if (Babylon.Texture?.WRAP_ADDRESSMODE !== undefined) {
      tex.wrapU = Babylon.Texture.WRAP_ADDRESSMODE;
      tex.wrapV = Babylon.Texture.WRAP_ADDRESSMODE;
    }
    textureCache.set(key, tex);
    return tex;
  }
  // Materiaalit jaetaan (korjauskierros 4, FPS): aiemmin joka
  // erällä (209 kpl) oli oma StandardMaterialinsa — sama
  // materiaali (tekstuuri + väri + maa-luokka) kelpaa kaikille
  // samanlaisille erille, eikä Babylonin tarvitse sitoa ja
  // tarkistaa 209:ää materiaalia joka ruudulla. Avaimessa on
  // myös maa-luokka, koska maa-erät saavat emissiivisen pohjan.
  // HUOM: tämä funktio on mountin ulkopuolella, joten tässä
  // on käytettävä tuotua Babylon-nimiavaruutta — pieni
  // `babylon` on olemassa vain mountin parametrina, ja sen
  // käyttö täällä kaatoi koko käynnistyksen kierroksella 4
  // ("babylon is not defined"). Ks. main-karttapohja-demo.test.mjs.
  const materialCache = new Map();
  function bucketMaterial(mountScene, bucket, diffuseTex) {
    const key = `${bucket.texture || "flat"}|${bucket.colorHex}|${bucket.ground ? "ground" : "surface"}`;
    let material = materialCache.get(key);
    if (material) return material;
    const spec = karttapohjaMaterialSpec(bucket);
    material = new Babylon.StandardMaterial(`karttapohja-mat-${key}`, mountScene);
    if (diffuseTex) {
      material.diffuseColor = new Babylon.Color3(1, 1, 1);
      material.diffuseTexture = diffuseTex;
    } else {
      const [r, g, b] = spec.diffuseColor;
      material.diffuseColor = new Babylon.Color3(r, g, b);
    }
    const [sr, sg, sb] = spec.specularColor;
    material.specularColor = new Babylon.Color3(sr, sg, sb);
    material.specularPower = spec.specularPower;
    // Kaksipuolinen paitsi maa-erillä (korjauskierros 4, FPS:
    // maa on aina ylhäältä katsottu taso, culling puolittaa
    // sen täyttökustannuksen; ks. adapterin selitys).
    material.backFaceCulling = spec.backFaceCulling;
    // Dynaamiset materiaalit (korjauskierros 5, valaistus):
    // maan emissiivinen pohja skaalataan päivänvalon mukaan
    // (yöllä 0) ja ikkuna/valolajit hehkuvat yöllä — näitä
    // EI jäädytetä, jotta applyTimeOfDay voi päivittää
    // emissiiviä. Staattiset materiaalit jäädytetään yhä.
    let dynamic = false;
    if (bucket.ground) {
      // Maan valon erillistesti (vaihe 1, kohta f): maan erät
      // saavat emissiivisen pohjan (korjauskierros 2, F1), jotta
      // torin maa ei jää keskiharmaaksi Babylonissa.
      const [er, eg, eb] = groundEmissiveColor(bucket.colorHex);
      material.emissiveColor = new Babylon.Color3(er, eg, eb);
      material.metadata = { astral: { groundEmissive: [er, eg, eb] } };
      dynamic = true;
    }
    // Erän on oltava PUHDAS valoerä (korjauskierros 5, valaistus):
    // erät ryhmitellään värin mukaan, joten sekaisin oleva
    // erä (esim. karusellin kulta + tree-glow samassa
    // #c9a227-erässä) hehkuisi väärin — karusellin pylväät
    // loistaisivat yöllä. Siksi hehku vain, jos JOKAINEN
    // erän laji on valolaji. light-string (valonauhan lamput)
    // on myös valo. Pois jäävä tree-glow-erä saa valonsa
    // yhä yövalojen oktaedrimeshistä (20 puuvaloa).
    const litKinds = (bucket.kinds || []).length > 0 && (bucket.kinds || []).every((k) =>
      k === "window" || k === "light-sphere" || k === "tree-glow" || k === "light-string");
    if (litKinds) {
      // Ikkunat ja valopallot syttyvät yöllä (korjauskierros 5,
      // valaistus): lämmin hehku, jonka voimakkuus on yöhehku.
      material.metadata = { astral: { litEmissive: [1, 0.8, 0.45] } };
      material.emissiveColor = new Babylon.Color3(0, 0, 0);
      dynamic = true;
    }
    // Staattinen materiaali: ei tarkistuksia joka ruudulla.
    if (!dynamic) material.freeze();
    materialCache.set(key, material);
    return material;
  }
  const adapter = {
    id: "senatintori-karttapohja",
    mount({ scene: mountScene, babylon }) {
      for (const bucket of batched.buckets) {
        const mesh = new babylon.Mesh(`karttapohja-${bucket.chunk}-${bucket.colorHex.slice(1)}-${bucketMeshes.length}`, mountScene);
        const vertexData = new babylon.VertexData();
        vertexData.positions = bucket.positions.slice();
        vertexData.normals = bucket.normals.slice();
        vertexData.indices = bucket.indices.slice();
        if (bucket.uvs?.length) vertexData.uvs = bucket.uvs.slice();
        // Staattinen puskuri (korjauskierros 4, FPS): erät eivät
        // muutu asennuksen jälkeen, joten päivitettävä puskuri
        // (true) on turhaa työtä joka ruudulla.
        vertexData.applyToMesh(mesh, false);
        // Teksturoidulla erällä diffuusi on valkoinen: kuvio
        // kantaa seinäväriä jo taustassaan (väri × väri
        // tummentaisi seinät kaksinkertaisesti). Litteällä
        // erällä diffuusi on erän väri kuten ennenkin.
        const diffuseTex = bucketTexture(mountScene, bucket);
        mesh.material = bucketMaterial(mountScene, bucket, diffuseTex);
        mesh.isPickable = false;
        // Staattinen mesh (korjauskierros 4, FPS): sijainti ei
        // muutu koskaan — maailmanmatriisin ja rajauslaatikon
        // laskenta joka ruudulla on turhaa 209 erälle. Lohkojen
        // näkyvyys toimii yhä setEnabledillä (ei muunnosta).
        mesh.freezeWorldMatrix();
        if (mesh.doNotSyncBoundingInfo !== undefined) mesh.doNotSyncBoundingInfo = true;
        mesh.metadata = {
          ...(mesh.metadata || {}),
          astral: { karttapohja: true, chunk: bucket.chunk, ground: bucket.ground, detailOnly: bucket.detailOnly },
        };
        bucketMeshes.push({ mesh, bucket });
      }
    },
    unmount() {
      for (const { mesh } of bucketMeshes) mesh.dispose?.();
      bucketMeshes.length = 0;
      for (const material of materialCache.values()) material.dispose?.();
      materialCache.clear();
      for (const tex of textureCache.values()) tex.dispose?.();
      textureCache.clear();
    },
  };
  await core.mount(adapter);

  // Vuorokauden valaistus (korjauskierros 5, valaistus):
  // kello (ydin astral-day-night-weather01, sovitus
  // senatintori-day-night01) + yövalojen oktaedrierä
  // kirjaston 283 hehkupisteestä. Hehkumesh on oma
  // staattinen meshinsä (ei erä), piilossa päivällä.
  const dayNight = createSenatintoriDayNight({ hour: 12 });
  const glowPoints = senatintoriGlowPoints(world);
  const glowData = buildGlowPointMeshData(glowPoints);
  const glowMesh = new Babylon.Mesh("karttapohja-glow-points", scene);
  const glowVertexData = new Babylon.VertexData();
  glowVertexData.positions = [...glowData.positions];
  glowVertexData.normals = [...glowData.normals];
  glowVertexData.indices = [...glowData.indices];
  glowVertexData.applyToMesh(glowMesh, false);
  const glowMaterial = new Babylon.StandardMaterial("karttapohja-glow-mat", scene);
  glowMaterial.diffuseColor = new Babylon.Color3(0, 0, 0);
  glowMaterial.specularColor = new Babylon.Color3(0, 0, 0);
  glowMaterial.emissiveColor = new Babylon.Color3(0, 0, 0);
  glowMaterial.backFaceCulling = false;
  glowMesh.material = glowMaterial;
  glowMesh.isPickable = false;
  glowMesh.setEnabled(false);
  glowMesh.metadata = { astral: { glowPoints: true } };
  glowMesh.freezeWorldMatrix();

  // Kellon viisarit (korjauskierros 6, kohta 5): dynaamiset
  // meshit, jotka seuraavat kohtauksen kellonaikaa.
  // Staattiset 10:10-viisarit on jätetty pois eristä (laji
  // "clock-hand"), joten ne eivät jää taulun päälle.
  // Keskipiste luetaan kellotaulun osasta, jotta mitat
  // pysyvät presetin mukana; z on 0,06 m taulun edessä
  // (kuten staattisilla viisareilla).
  function boxVertexData(width, height, depth) {
    const w = width / 2, h = height / 2, d = depth / 2;
    const corners = [
      [-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d],
      [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d],
    ];
    // Tahkot ulospäin (litteät normaalit); materiaali on
    // kaksipuolinen, joten kierto ei ratkaise näkyvyyttä.
    const quads = [
      [0, 1, 2, 3, [0, 0, -1]], [5, 4, 7, 6, [0, 0, 1]],
      [4, 0, 3, 7, [-1, 0, 0]], [1, 5, 6, 2, [1, 0, 0]],
      [3, 2, 6, 7, [0, 1, 0]], [4, 5, 1, 0, [0, -1, 0]],
    ];
    const positions = [], normals = [], indices = [];
    for (const [a, b, c, e, n] of quads) {
      const base = positions.length / 3;
      for (const vi of [a, b, c, e]) {
        positions.push(...corners[vi]);
        normals.push(...n);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return { positions, normals, indices };
  }
  // Korjauskierros 7, kohta 6: kellotaulu kaikille neljälle
  // sivulle. Taulut löytyvät datasta (clock-face*), normaali
  // lasketaan taulun keskikohdasta rummun akseliin nähden
  // (taulujen keskipiste = akseli). Jokaisella taululla on omat
  // dynaamiset viisarit + taustavalorengas (halo) taulun
  // ympärillä. Kehys (clockFaceFrame) takaa, ettei yksikään
  // taulu ole peilikuva: right = up × n, yaw = atan2(nx, nz).
  const clockFaceObjects = world.objects().filter((o) => o.sourceId.startsWith("senatintori:cathedral:clock-face"));
  const clockFaces = [];
  if (clockFaceObjects.length === 0) {
    console.warn("Astral karttapohja: kellotaulua ei löytynyt, viisarit pois päältä.");
  } else {
    const axisX = clockFaceObjects.reduce((s, o) => s + (o.bounds.min[0] + o.bounds.max[0]) / 2, 0) / clockFaceObjects.length;
    const axisZ = clockFaceObjects.reduce((s, o) => s + (o.bounds.min[2] + o.bounds.max[2]) / 2, 0) / clockFaceObjects.length;
    for (const face of clockFaceObjects) {
      const center = [
        (face.bounds.min[0] + face.bounds.max[0]) / 2,
        (face.bounds.min[1] + face.bounds.max[1]) / 2,
        (face.bounds.min[2] + face.bounds.max[2]) / 2,
      ];
      let normal = [center[0] - axisX, 0, center[2] - axisZ];
      if (Math.hypot(normal[0], normal[2]) < 1e-6) normal = [0, 0, 1];
      const frame = clockFaceFrame(normal);
      clockFaces.push({
        name: face.sourceId.replace("senatintori:cathedral:clock-face", "clock") || "clock",
        center,
        handCenter: [center[0] + frame.normal[0] * 0.06, center[1], center[2] + frame.normal[2] * 0.06],
        haloCenter: [center[0] + frame.normal[0] * 0.02, center[1], center[2] + frame.normal[2] * 0.02],
        frame,
      });
    }
  }
  const clockHands = [];
  const clockHalos = [];
  const clockTwelves = [];
  let clockHandMaterial = null;
  let clockHaloMaterial = null;
  if (clockFaces.length > 0) {
    clockHandMaterial = new Babylon.StandardMaterial("karttapohja-clock-hand-mat", scene);
    clockHandMaterial.diffuseColor = new Babylon.Color3(0.14, 0.15, 0.17);
    clockHandMaterial.specularColor = new Babylon.Color3(0, 0, 0);
    clockHandMaterial.backFaceCulling = false;
    // Taustavalo: lämmin rengas taulun ympärillä (säteellä 1,95
    // kehystä 1,75 isompi, joten rengas näkyy), oma materiaali,
    // jonka emissiivisyys seuraa yöhehkua — päivällä himmeä,
    // yöllä kirkas (clockBacklightEmissive).
    clockHaloMaterial = new Babylon.StandardMaterial("karttapohja-clock-halo-mat", scene);
    clockHaloMaterial.diffuseColor = new Babylon.Color3(0.35, 0.3, 0.2);
    clockHaloMaterial.specularColor = new Babylon.Color3(0, 0, 0);
    clockHaloMaterial.emissiveColor = new Babylon.Color3(1, 0.8, 0.45);
    clockHaloMaterial.backFaceCulling = false;
    for (const face of clockFaces) {
      const halo = Babylon.MeshBuilder.CreateDisc(`karttapohja-clock-halo-${face.name}`, { radius: 1.95, tessellation: 48 }, scene);
      halo.position = new Babylon.Vector3(face.haloCenter[0], face.haloCenter[1], face.haloCenter[2]);
      halo.rotation.y = face.frame.yaw;
      halo.material = clockHaloMaterial;
      halo.isPickable = false;
      halo.metadata = { astral: { clockHalo: face.name } };
      clockHalos.push(halo);
      for (const [name, spec] of [["hour", SENATINTORI_CLOCK_HANDS.hour], ["minute", SENATINTORI_CLOCK_HANDS.minute]]) {
        const mesh = new Babylon.Mesh(`karttapohja-clock-${face.name}-${name}`, scene);
        const handData = boxVertexData(spec.width, spec.length, SENATINTORI_CLOCK_HANDS.depth);
        const handVertexData = new Babylon.VertexData();
        handVertexData.positions = handData.positions;
        handVertexData.normals = handData.normals;
        handVertexData.indices = handData.indices;
        handVertexData.applyToMesh(mesh, false);
        mesh.material = clockHandMaterial;
        mesh.isPickable = false;
        mesh.metadata = { astral: { clockHand: name, clockFace: face.name } };
        clockHands.push({ mesh, spec, name, face });
      }
      // Korjauskierros 8: 12-merkki jokaiseen tauluun — paljaalla
      // kiekolla viisarien lukema on silmämääräinen arvio ("klo 9"
      // kierroksella 7). Tumma pystyviiva taulun yläreunassa
      // (keskipiste 1,42 m keskipisteestä, 0,30 m pitkä):
      // minuuttiviisari (1,21 m) ei ylety siihen, kehys (1,75 m)
      // rajaa sen sisään. Sama materiaali ja LOD-sääntö kuin
      // viisareilla; paikka johdetaan taulun kehyksestä, joten
      // merkki on oikein myös korjatussa (oikeakätisessä)
      // renderissä.
      const twelveData = boxVertexData(0.14, 0.3, SENATINTORI_CLOCK_HANDS.depth);
      const twelveVertexData = new Babylon.VertexData();
      twelveVertexData.positions = twelveData.positions;
      twelveVertexData.normals = twelveData.normals;
      twelveVertexData.indices = twelveData.indices;
      const twelve = new Babylon.Mesh(`karttapohja-clock-${face.name}-twelve`, scene);
      twelveVertexData.applyToMesh(twelve, false);
      twelve.position = new Babylon.Vector3(face.handCenter[0], face.handCenter[1] + 1.42, face.handCenter[2]);
      twelve.rotationQuaternion = Babylon.Quaternion.RotationYawPitchRoll(face.frame.yaw, 0, 0);
      twelve.material = clockHandMaterial;
      twelve.isPickable = false;
      twelve.metadata = { astral: { clockTwelve: face.name } };
      clockTwelves.push(twelve);
    }
  }
  // Asettaa viisarit kohtauksen tunnille kaikilla tauluilla:
  // laatikko on keskipisteessään (pitkä akseli y), joten sen
  // paikka on taulun keskipiste + suunta × pituus/2 ja suunta
  // on perus-yaw (normaali) × paikallinen z-kierto −kulma.
  function applyClockHands() {
    if (clockFaces.length === 0 || clockHands.length === 0) return;
    const { hourAngle, minuteAngle } = clockHandAngles(dayNight.hour);
    for (const { mesh, spec, name, face } of clockHands) {
      const angle = name === "hour" ? hourAngle : minuteAngle;
      const dir = clockHandWorldDirection(angle, face.frame.normal);
      mesh.position = new Babylon.Vector3(
        face.handCenter[0] + dir[0] * spec.length / 2,
        face.handCenter[1] + dir[1] * spec.length / 2,
        face.handCenter[2] + dir[2] * spec.length / 2);
      mesh.rotationQuaternion = Babylon.Quaternion.RotationYawPitchRoll(face.frame.yaw, 0, 0)
        .multiply(Babylon.Quaternion.RotationAxis(Babylon.Vector3.Forward(), -angle));
    }
  }

  // Raitiovaunut (V2/V3, 2026-12-16; Mika: "ratikat liikkumaan
  // sillä vuorovälillä mitä pyysin" — n. 2 min): kaksi vaunua
  // (vihreä 2A, keltainen 2B) puolen silmukan välein. Vaunun
  // paikallinen +X on keula; juuren rotation.y = -headingRad
  // (Astral heading = atan2(dz, dx); Babylonin Y-kierto vie
  // +X:n suuntaan (cos θ, 0, -sin θ), joten θ = -heading.
  // Selaintarkistus: keulan on osoitettava kulkusuuntaan —
  // jos se on peilissä, merkki on väärin päin.)
  // Ovet liukuvat auki pysähdyksissä (dwell) ja kiinni ajossa.
  const tramMaterials = new Map();
  function tramMaterial(key, rgb, emissive = 0) {
    const cacheKey = `${key}:${rgb.join(",")}:${emissive}`;
    let mat = tramMaterials.get(cacheKey);
    if (!mat) {
      mat = new Babylon.StandardMaterial(`karttapohja-tram-mat-${key}`, scene);
      mat.diffuseColor = new Babylon.Color3(rgb[0], rgb[1], rgb[2]);
      mat.specularColor = new Babylon.Color3(0.05, 0.05, 0.05);
      if (emissive > 0) mat.emissiveColor = new Babylon.Color3(rgb[0] * emissive, rgb[1] * emissive, rgb[2] * emissive);
      mat.backFaceCulling = false;
      tramMaterials.set(cacheKey, mat);
    }
    return mat;
  }
  const trams = [];
  for (const [key, startS] of [["A", 0], ["B", LOOP_LENGTH / 2]]) {
    const vaunu = createVaunu({ key });
    const root = new Babylon.TransformNode(`karttapohja-tram-${key}`, scene);
    root.metadata = { astral: { tram: key } };
    const doorMeshes = [];
    for (const part of vaunu.parts) {
      const mesh = Babylon.MeshBuilder.CreateBox(
        `karttapohja-tram-${key}-${part.id}`,
        { width: part.size[0], height: part.size[1], depth: part.size[2] },
        scene,
      );
      mesh.position = new Babylon.Vector3(part.center[0], part.center[1], part.center[2]);
      mesh.parent = root;
      mesh.isPickable = false;
      mesh.material = tramMaterial(part.kind, part.color, part.emissive ?? 0);
      mesh.metadata = { astral: { tram: key, tramPart: part.id } };
      if (part.kind === "door") {
        doorMeshes.push({ mesh, closedX: part.door.closedX, slide: part.door.leaf * DOOR_LEAF_SLIDE_M, offset: 0 });
      }
    }
    trams.push({ key, tramId: vaunu.tramId, run: createTramRun(startS), root, doorMeshes });
  }
  let tramLastTick = Date.now();
  function stepTrams() {
    const now = Date.now();
    const dt = Math.min(Math.max((now - tramLastTick) / 1000, 0), 0.5);
    tramLastTick = now;
    for (const tram of trams) {
      tram.run.step(dt);
      const pose = tram.run.pose();
      tram.root.position = new Babylon.Vector3(pose.x, 0, pose.z);
      tram.root.rotation.y = -pose.headingRad;
      // Ovet: auki pysähdyksessä, kiinni ajossa; liuku pehmenee.
      const target = tram.run.phase === "dwell" ? 1 : 0;
      for (const door of tram.doorMeshes) {
        const want = door.slide * target;
        door.offset += (want - door.offset) * 0.25;
        if (Math.abs(door.offset - want) < 0.005) door.offset = want;
        door.mesh.position.x = door.closedX + door.offset;
      }
    }
  }
  // Ensimmäinen sijoitus heti (ei odoteta ensimmäistä ajastinta).
  stepTrams();
  const tramTimer = setInterval(stepTrams, 100);

  // Nosturin kyltti -> observatorio (korjauskierros 7, lisäys 2,
  // Mika 2026-12-16 11:14 EET): kylttiä klikkaamalla siirrytään
  // observatorioon (/observatorio/, sama polku esikatselussa ja
  // tuotannossa). Erät ovat väri/lohkoryhmiteltyjä, joten itse
  // laattaa ei voi poimia erästä — kyltin kohdalle tehdään oma
  // näkymätön poimittava taso (kuten kellon viisarit ovat omia
  // meshejään). Taso on laatan kokoinen, sen keskellä, 0,06 m
  // laatan etupinnan edessä (kirjainten edessä, z 70,90).
  // Napautus erotetaan kameran pyörityksestä (pointerdown/up,
  // liike < 8 px ja kesto < 600 ms); veto ei navigoi.
  // Sama linkki on myös apuikkunassa (map01), joten
  // observatorioon pääsee, vaikka kyltti ei olisi näkyvissä.
  const craneSignPlate = world.objects().find((o) => o.sourceId === "senatintori:square:crane:sign:plate");
  let craneSignMesh = null;
  let craneSignMaterial = null;
  let craneSignPointerDown = null;
  function onCraneSignPointerDown(event) {
    craneSignPointerDown = { x: event.clientX ?? 0, y: event.clientY ?? 0, at: Date.now() };
  }
  function onCraneSignPointerUp(event) {
    const down = craneSignPointerDown;
    craneSignPointerDown = null;
    if (!down || !craneSignMesh) return;
    const moved = Math.hypot((event.clientX ?? 0) - down.x, (event.clientY ?? 0) - down.y);
    if (moved >= 8 || Date.now() - down.at >= 600) return;
    const px = Number.isFinite(scene.pointerX) ? scene.pointerX : (event.offsetX ?? 0);
    const py = Number.isFinite(scene.pointerY) ? scene.pointerY : (event.offsetY ?? 0);
    let pick = null;
    try { pick = scene.pick(px, py); } catch { return; }
    if (pick?.hit && pick.pickedMesh === craneSignMesh) {
      window.location.assign(KARTTAPOHJA_OBSERVATORY_URL);
    }
  }
  if (!craneSignPlate) {
    console.warn("Astral karttapohja: nosturin kylttiä ei löytynyt, observatorio-linkki pois päältä.");
  } else {
    const plateCenter = [
      (craneSignPlate.bounds.min[0] + craneSignPlate.bounds.max[0]) / 2,
      (craneSignPlate.bounds.min[1] + craneSignPlate.bounds.max[1]) / 2,
      (craneSignPlate.bounds.min[2] + craneSignPlate.bounds.max[2]) / 2,
    ];
    const plateWidth = craneSignPlate.bounds.max[0] - craneSignPlate.bounds.min[0];
    const plateHeight = craneSignPlate.bounds.max[1] - craneSignPlate.bounds.min[1];
    craneSignMesh = Babylon.MeshBuilder.CreatePlane("karttapohja-crane-sign-link",
      { width: plateWidth, height: plateHeight }, scene);
    craneSignMesh.position = new Babylon.Vector3(plateCenter[0], plateCenter[1], plateCenter[2] + 0.1);
    craneSignMaterial = new Babylon.StandardMaterial("karttapohja-crane-sign-link-mat", scene);
    craneSignMaterial.diffuseColor = new Babylon.Color3(0, 0, 0);
    craneSignMaterial.specularColor = new Babylon.Color3(0, 0, 0);
    craneSignMaterial.emissiveColor = new Babylon.Color3(0, 0, 0);
    craneSignMaterial.alpha = 0;
    craneSignMaterial.backFaceCulling = false;
    craneSignMesh.material = craneSignMaterial;
    craneSignMesh.isPickable = true;
    craneSignMesh.metadata = { astral: { craneSignLink: true, href: KARTTAPOHJA_OBSERVATORY_URL } };
    canvas.addEventListener("pointerdown", onCraneSignPointerDown);
    canvas.addEventListener("pointerup", onCraneSignPointerUp);
  }

  // Soveltaa kellonajan 3D-näkymään: taivas + sumu, hemi- ja
  // aurinkovalo (yöllä kuuvalo), maan emissiivinen pohja
  // (päivällä täysillä, yöllä 0), ikkuna/valolajien hehku
  // ja hehkupisteiden mesh (yövalot).
  function applyTimeOfDay() {
    const state = dayNight.state();
    const [sr, sg, sb] = state.skyColor;
    scene.clearColor = new Babylon.Color4(sr, sg, sb, 1);
    scene.fogColor = new Babylon.Color3(sr, sg, sb);
    const [lr, lg, lb] = state.lightColor;
    const hemi = scene.lights.find((l) => l.name === "senatintori-day-ambient");
    if (hemi) {
      hemi.intensity = state.hemiIntensity;
      hemi.diffuseColor = new Babylon.Color3(lr, lg, lb);
      hemi.groundColor = new Babylon.Color3(sr * 0.45, sg * 0.45, sb * 0.45);
    }
    const sun = scene.lights.find((l) => l.name === "senatintori-sunlight");
    if (sun) {
      const [dx, dy, dz] = state.sunDirection;
      sun.direction = new Babylon.Vector3(dx, dy, dz);
      sun.position = new Babylon.Vector3(-dx * 100, -dy * 100, -dz * 100);
      sun.intensity = state.sunIntensity;
      sun.diffuseColor = new Babylon.Color3(lr, lg, lb);
    }
    for (const material of materialCache.values()) {
      const meta = material.metadata?.astral;
      if (!meta) continue;
      if (meta.groundEmissive) {
        const [r, g, b] = meta.groundEmissive;
        material.emissiveColor = new Babylon.Color3(
          r * state.groundGlow, g * state.groundGlow, b * state.groundGlow);
      }
      if (meta.litEmissive) {
        const [r, g, b] = meta.litEmissive;
        material.emissiveColor = new Babylon.Color3(
          r * state.nightGlow, g * state.nightGlow, b * state.nightGlow);
      }
    }
    glowMesh.setEnabled(state.nightGlow > 0.02);
    glowMaterial.emissiveColor = new Babylon.Color3(
      state.nightGlow, 0.72 * state.nightGlow, 0.3 * state.nightGlow);
    // Korjauskierros 7, kohta 6: kellojen taustavalo — päivällä
    // himmeä (0,15), yöllä kirkas (1,0), seuraa yöhehkua.
    if (clockHaloMaterial) {
      const glow = clockBacklightEmissive(state.nightGlow);
      clockHaloMaterial.emissiveColor = new Babylon.Color3(glow, 0.8 * glow, 0.45 * glow);
    }
    // Kellon viisarit seuraavat samaa tuntia kuin valaistus.
    applyClockHands();
  }

  // Lohkonäkyvyys (SenaatintoriChunks, kirjaston loading()-rajat
  // near 120 m / far 220 m). Etäisyys on lähempi kameran paikasta
  // ja katsomispisteestä mitatuista (chunkLodDistance): lohko
  // piiloutuu vain, jos se on kaukana molemmista — korkea
  // yleiskatsaus ei piilota katsottavia lohkoja, eikä kameran
  // vieressä oleva lohko katoa, kun katse on muualla
  // (korjauskierros 2026-12-15 (2), kohta 5). Päivitetään FPS-rivillä.
  function applyChunkVisibility() {
    const t = runtime.camera.target;
    const focus = [t.x, t.y, t.z];
    const p = runtime.camera.position;
    const cameraPosition = [p.x, p.y, p.z];
    for (const { mesh, bucket } of bucketMeshes) {
      // 'always' on aina full (maasto ei koskaan piiloudu);
      // sen rajauslaatikko on koko kaupunki, joten etäisyys siihen
      // piilottaisi sen väärin kaukaa.
      if (bucket.chunk === "always") { mesh.setEnabled(true); continue; }
      const bounds = chunkBounds.get(bucket.chunk);
      const lod = bounds
        ? lodForDistance(chunkLodDistance(cameraPosition, focus, bounds), { nearDistance: loading.nearDistance, farDistance: loading.farDistance })
        : "full";
      mesh.setEnabled(lod !== "hidden" && !(lod === "reduced" && bucket.detailOnly));
    }
    // Kellon viisarit + taustavalorenkaat (korjauskierros 6,
    // kohta 5; 7, kohta 6): dynaamiset meshit piiloutuvat
    // reduced-tilassa kuten kellotaulun detail-eräkin — muuten
    // viisarit leijuisivat ilman taulua.
    const kirkkoBounds = chunkBounds.get("kirkko");
    const kirkkoLod = kirkkoBounds
      ? lodForDistance(chunkLodDistance(cameraPosition, focus, kirkkoBounds), { nearDistance: loading.nearDistance, farDistance: loading.farDistance })
      : "full";
    for (const { mesh } of clockHands) mesh.setEnabled(kirkkoLod === "full");
    for (const halo of clockHalos) halo.setEnabled(kirkkoLod === "full");
    for (const twelve of clockTwelves) twelve.setEnabled(kirkkoLod === "full");
  }

  function setCameraTo(position, target) {
    // Palauta/näkymänvaihto: täysi reset (korjauskierros 4,
    // kohta 4) — pelkkä alpha/beta/radius/target -asetus jätti
    // inertian ja interpolaation voimaan, joten kamera näytti
    // jäävän vanhaan näkymään. Virheet näytetään (ei hiljaista
    // nielemistä): apuikkunan viewClick nielaisee poikkeukset,
    // joten vika jäisi muuten näkymättömiin.
    try {
      resetKarttapohjaCamera(runtime.camera, position, target);
    } catch (error) {
      console.error("Astral karttapohja: kameran asetus epäonnistui", error);
      errorBox.textContent = `Kameranäkymän vaihto epäonnistui: ${error.message || error}`;
      throw error;
    }
    applyChunkVisibility();
  }
  function setCameraView(name) {
    if (name === "start") {
      setCameraTo(framing.camera.position, framing.camera.target);
      return;
    }
    const view = VIEWS[name];
    if (view) setCameraTo(view.position, view.target);
  }

  mapWindow = createSenatintoriKarttapohjaMap({
    host: document.body,
    world,
    getCamera: () => {
      const p = runtime.camera.position;
      const t = runtime.camera.target;
      // Korjauskierros 7, kohta 1: arc-parametrit mukaan —
      // position on johdettu ja hetken vanha näkymän vaihdon
      // jälkeen, alpha/beta/radius ovat arvovaltaiset.
      return {
        position: [p.x, p.y, p.z], target: [t.x, t.y, t.z],
        alpha: runtime.camera.alpha, beta: runtime.camera.beta,
        radius: runtime.camera.radius,
      };
    },
    setCameraView,
    timeOfDay: {
      hour: dayNight.hour,
      onChange: ({ hour, auto }) => {
        dayNight.setHour(hour);
        dayNight.setAuto(auto);
        applyTimeOfDay();
      },
    },
  });
  // Tallennettu kellonaika (apuikkunan prefseistä) voittaa
  // oletuksen 12:00 — apuikkuna omistaa ajan, demo soveltaa sen.
  dayNight.setHour(mapWindow.getState().time.hour);
  dayNight.setAuto(mapWindow.getState().time.auto);
  applyTimeOfDay();
  // Automaattinen kierto (1 s välein, 0,25 h/askel):
  // kello etenee vain, kun kierto on päällä; apuikkunan
  // liukusäädin päivittyy setTimeOfDay:llä ilman
  // takaisinkutsua. Askel on liukusäätimen ruudukko
  // (0,25 h), jotta näyttö, nuppi ja kellon viisarit
  // pysyvät aina samaa mieltä (korjauskierros 6, sivuhuomio).
  const clockTimer = setInterval(() => {
    if (dayNight.hoursPerSecond <= 0) return;
    const state = dayNight.advance(1);
    mapWindow?.setTimeOfDay(state.hour, true);
    applyTimeOfDay();
  }, 1000);

  // Maan valon diagnostiikka (erillistesti, selaimessa tarkistettava).
  window.AstralKarttapohjaDiag = () => {
    const ground = bucketMeshes.find(({ bucket }) => bucket.ground);
    const hemi = scene.lights.find((l) => l.name === "senatintori-day-ambient");
    const sun = scene.lights.find((l) => l.name === "senatintori-sunlight");
    // Korjauskierros 6, kohta 5: kellon viisarit (kulmat
    // myötäpäivään 12:sta, radiaaneina) — selaintarkistus
    // voi todeta niistä, että taulu näyttää kohtauksen aikaa.
    const clockAngles = clockHandAngles(dayNight.hour);
    return {
      backend: core.backend,
      fps: Math.round(lastFps),
      meshes: scene.meshes.length,
      karttapohjaMeshes: bucketMeshes.length,
      texturedMeshes: summary.texturedMeshCount,
      triangles: summary.triangleCount,
      skippedCrystalFaces: summary.skippedExcluded,
      // Korjauskierros 4: jaetut materiaalit (ennen 209, yksi/erä)
      // + apuikkunan leveys, jotta selaintarkistus voi todeta
      // materiaalien jaon ja ikkunan koon ilman arvaamista.
      materials: materialCache.size,
      textures: textureCache.size,
      mapWidth: mapWindow?.getState?.().width ?? null,
      // Korjauskierros 7, lisäys 2: nosturin kyltti -> observatorio.
      craneSignLink: craneSignMesh ? {
        href: KARTTAPOHJA_OBSERVATORY_URL,
        position: [craneSignMesh.position.x, craneSignMesh.position.y, craneSignMesh.position.z],
      } : null,
      groundEmissive: ground?.mesh.material.emissiveColor,
      groundDiffuse: ground?.mesh.material.diffuseColor,
      groundBackFaceCulling: ground?.mesh.material.backFaceCulling ?? null,
      hemiIntensity: hemi?.intensity,
      sunIntensity: sun?.intensity,
      // Korjauskierros 5, valaistus: kellonaika, vaihe,
      // yövalojen tila ja hehkupisteiden määrä.
      time: {
        hour: dayNight.hour,
        phase: dayNight.phase,
        nightGlow: dayNight.state().nightGlow,
        glowPoints: glowPoints.length,
        glowEnabled: glowMesh.isEnabled?.() ?? false,
        clockHands: clockHands.length,
        clockFaces: clockFaces.length,
        clockHalos: clockHalos.length,
        clockTwelveMarks: clockTwelves.length,
        clockHourAngle: clockAngles.hourAngle,
        clockMinuteAngle: clockAngles.minuteAngle,
      },
      camera: {
        position: [runtime.camera.position.x, runtime.camera.position.y, runtime.camera.position.z],
        target: [runtime.camera.target.x, runtime.camera.target.y, runtime.camera.target.z],
        radius: runtime.camera.radius,
        alpha: runtime.camera.alpha,
        beta: runtime.camera.beta,
      },
      // Raitiovaunut V2/V3: paikka, vaihe (drive/dwell) ja ovien tila
      // — selaintarkistus voi todeta, että ratikat liikkuvat ja
      // pysähtyvät pysäkeille.
      trams: trams.map((t) => {
        const pose = t.run.pose();
        return {
          key: t.key,
          tramId: t.tramId,
          s: Math.round(t.run.s * 10) / 10,
          x: Math.round(pose.x * 10) / 10,
          z: Math.round(pose.z * 10) / 10,
          headingDeg: Math.round(pose.headingRad * 180 / Math.PI),
          leg: pose.leg,
          phase: t.run.phase,
          stopsHit: t.run.stopsHit,
          laps: t.run.laps,
          doorsOpen: Math.abs(t.doorMeshes[0]?.offset ?? 0) > 0.1,
        };
      }),
      loopLength: LOOP_LENGTH,
      loopStops: LOOP_STOPS.map((s) => s.id),
      // Lounaiskulman laatikon tunnistus (2026-12-17): selaintarkistus
      // näki raiteella ~4–5 m vaalean laatikon, jota kirjasto-/
      // maailmadata ei selitä — nämä kaksi apuria kertovat, mikä
      // mesh siinä kohdassa oikeasti on, ilman arvaamista.
      // meshesNear: kaikki scenen meshit, joiden maailman
      // rajauslaatikko on (x, z):n säteellä — etäisyys mitataan
      // laatikon lähimpään reunaan, EI keskipisteeseen, koska
      // erä-meshit kattavat kokonaisia lohkoja ja niiden keskipiste
      // on kymmenien metrien päässä (keskipiste-suodatus palautti
      // tyhjän listan 17.12., vaikka laatikko on ruudulla).
      meshesNear(x, z, radius = 15) {
        const out = [];
        for (const mesh of scene.meshes) {
          if (typeof mesh.getBoundingInfo !== "function") continue;
          const bb = mesh.getBoundingInfo().boundingBox;
          const mn = bb.minimumWorld, mx = bb.maximumWorld;
          const dx = Math.max(mn.x - x, 0, x - mx.x);
          const dz = Math.max(mn.z - z, 0, z - mx.z);
          const boxDist = Math.hypot(dx, dz);
          if (boxDist > radius) continue;
          const c = bb.centerWorld;
          const r2 = (v) => Math.round(v * 100) / 100;
          out.push({
            name: mesh.name,
            boxDist: r2(boxDist),
            center: [r2(c.x), r2(c.y), r2(c.z)],
            min: [r2(mn.x), r2(mn.y), r2(mn.z)],
            max: [r2(mx.x), r2(mx.y), r2(mx.z)],
            enabled: typeof mesh.isEnabled === "function" ? mesh.isEnabled() : null,
            astral: mesh.metadata?.astral ?? null,
          });
        }
        return out;
      },
      // pickAt: mesh, johon ruudun piste (px, py) osuu
      // (canvas-koordinaatit, kuten scene.pick).
      pickAt(px, py) {
        let pick = null;
        try { pick = scene.pick(px, py); } catch { return null; }
        if (!pick?.hit || !pick.pickedMesh) return null;
        const m = pick.pickedMesh;
        const bb = typeof m.getBoundingInfo === "function" ? m.getBoundingInfo().boundingBox : null;
        const r2 = (v) => Math.round(v * 100) / 100;
        return {
          name: m.name,
          position: [r2(m.position.x), r2(m.position.y), r2(m.position.z)],
          centerWorld: bb ? [r2(bb.centerWorld.x), r2(bb.centerWorld.y), r2(bb.centerWorld.z)] : null,
          astral: m.metadata?.astral ?? null,
        };
      },
    };
  };

  await core.mount({
    id: "senatintori-karttapohja-camera",
    unmount() {
      clearInterval(clockTimer);
      clearInterval(tramTimer);
      for (const tram of trams) {
        tram.root.dispose?.();
      }
      glowMesh?.dispose?.();
      glowMaterial?.dispose?.();
      for (const { mesh } of clockHands) mesh.dispose?.();
      for (const halo of clockHalos) halo.dispose?.();
      for (const twelve of clockTwelves) twelve.dispose?.();
      clockHandMaterial?.dispose?.();
      clockHaloMaterial?.dispose?.();
      craneSignMesh?.dispose?.();
      craneSignMaterial?.dispose?.();
      canvas.removeEventListener?.("pointerdown", onCraneSignPointerDown);
      canvas.removeEventListener?.("pointerup", onCraneSignPointerUp);
      mapWindow?.destroy();
      runtime?.dispose();
    },
  });

  backendDetails = `Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason ? ` · WebGPU-varasyy: ${core.fallbackReason}` : ""}`;
  setCameraTo(framing.camera.position, framing.camera.target);
  status.textContent = `${backendDetails} · Senaatintori ${summary.triangleCount} kolmiota (${summary.meshCount} erää) · aloituskehystys ${framing.candidateId} (${framing.visible}/${framing.total})`;
  // Debug-tuloste sivulle (?diag=...): selaimissa, joissa konsolia
  // ei saa auki (pilviselain, puhelin), diag ajetaan URL-parametrilla
  // ja tulos kirjoitetaan näkyvään <pre>-elementtiin, jonka
  // selaintarkistus voi lukea suoraan sivulta.
  // Esim. ?diag=meshesNear:-104.6,36.6,15, ?diag=pickAt:870,822
  // (ruudun koordinaatit oletusnäkymässä) tai ?diag=trams.
  try {
    const diagParam = new URLSearchParams(window.location.search).get("diag");
    if (diagParam) {
      const diag = window.AstralKarttapohjaDiag();
      let out = null;
      const [fn, argStr] = diagParam.split(":");
      if (fn === "meshesNear" && typeof diag.meshesNear === "function") {
        const [x, z, r] = (argStr || "").split(",").map(Number);
        out = diag.meshesNear(x, z, r);
      } else if (fn === "pickAt" && typeof diag.pickAt === "function") {
        const [px, py] = (argStr || "").split(",").map(Number);
        out = diag.pickAt(px, py);
      } else if (fn === "trams") {
        out = diag.trams;
      } else if (fn === "all") {
        out = diag;
      }
      const pre = document.createElement("pre");
      pre.id = "astral-diag-output";
      pre.textContent = JSON.stringify(out, null, 2);
      pre.style.cssText = "position:fixed;left:8px;top:8px;z-index:9999;background:#fff;color:#000;font-size:12px;max-height:80vh;overflow:auto;padding:8px;margin:0;";
      document.body.appendChild(pre);
    }
  } catch { /* debug-tuloste vain; virhe ei saa kaataa sivua */ }
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  errorBox.textContent = `Karttapohjan käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Testi ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
