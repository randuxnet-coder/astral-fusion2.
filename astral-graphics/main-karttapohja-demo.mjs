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
 */
import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { chunkLodDistance, lodForDistance } from "./SenaatintoriChunks.mjs";
import { groundEmissiveColor } from "./SenaatintoriGroundLight.mjs";
import { createKarttapohjaBatches, karttapohjaMaterialSpec, resetKarttapohjaCamera } from "../games/senatintori-karttapohja-adapter01.mjs";
import { drawChurchFacadeTexture, drawCobbleTexture, drawCopperTexture, drawFacadeTexture, drawGraniteTexture, drawRoofTexture, drawSlabTexture, drawTerraceTexture, SENATINTORI_TEXTURE_TILES } from "../games/senatintori-textures01.mjs";
import { frameKarttapohjaStart } from "../games/senatintori-framing01.mjs";
import { createSenatintoriKarttapohjaMap } from "../games/senatintori-karttapohja-map01.mjs";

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
    if (bucket.ground) {
      // Maan valon erillistesti (vaihe 1, kohta f): maan erät
      // saavat emissiivisen pohjan (korjauskierros 2, F1), jotta
      // torin maa ei jää keskiharmaaksi Babylonissa.
      const [er, eg, eb] = groundEmissiveColor(bucket.colorHex);
      material.emissiveColor = new Babylon.Color3(er, eg, eb);
    }
    // Staattinen materiaali: ei tarkistuksia joka ruudulla.
    material.freeze();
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
      return { position: [p.x, p.y, p.z], target: [t.x, t.y, t.z] };
    },
    setCameraView,
  });

  // Maan valon diagnostiikka (erillistesti, selaimessa tarkistettava).
  window.AstralKarttapohjaDiag = () => {
    const ground = bucketMeshes.find(({ bucket }) => bucket.ground);
    const hemi = scene.lights.find((l) => l.name === "senatintori-day-ambient");
    const sun = scene.lights.find((l) => l.name === "senatintori-sunlight");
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
      groundEmissive: ground?.mesh.material.emissiveColor,
      groundDiffuse: ground?.mesh.material.diffuseColor,
      groundBackFaceCulling: ground?.mesh.material.backFaceCulling ?? null,
      hemiIntensity: hemi?.intensity,
      sunIntensity: sun?.intensity,
      camera: {
        position: [runtime.camera.position.x, runtime.camera.position.y, runtime.camera.position.z],
        target: [runtime.camera.target.x, runtime.camera.target.y, runtime.camera.target.z],
        radius: runtime.camera.radius,
        alpha: runtime.camera.alpha,
        beta: runtime.camera.beta,
      },
    };
  };

  await core.mount({
    id: "senatintori-karttapohja-camera",
    unmount() {
      mapWindow?.destroy();
      runtime?.dispose();
    },
  });

  backendDetails = `Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason ? ` · WebGPU-varasyy: ${core.fallbackReason}` : ""}`;
  setCameraTo(framing.camera.position, framing.camera.target);
  status.textContent = `${backendDetails} · Senaatintori ${summary.triangleCount} kolmiota (${summary.meshCount} erää) · aloituskehystys ${framing.candidateId} (${framing.visible}/${framing.total})`;
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  errorBox.textContent = `Karttapohjan käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Testi ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
