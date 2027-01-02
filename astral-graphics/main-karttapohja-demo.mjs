/**
 * Senaatintori-karttapohjan demotestaus (vaihe 1 + taikuri).
 *
 * Koko ruudun 3D-näkymä PR #88:n kirjastosta + apuikkuna samasta
 * kartasta ylhäältä. Taikuri on ensimmäinen pelattava hahmo kartalla
 * (2026-12-18): luonnollisen kokoinen, kävelee WASD/nuolet/joystick,
 * kamera seuraa, nousee pysähtyneeseen ratikkaan ja istuu penkille.
 * Ei Seikka-liitosta.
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
import { ROADSTER_START, createTaikuriRoadster, stepRoadsterState, roadsterCanEnter } from "./TaikuriRoadster01.mjs";
import { createFreeCameraControls } from "./FreeCameraControls01.mjs";
import { createWizardWalkControl } from "./WizardWalkControl01.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { chunkLodDistance, lodForDistance } from "./SenaatintoriChunks.mjs";
import { groundEmissiveColor } from "./SenaatintoriGroundLight.mjs";
import { buildGlowPointMeshData, clockBacklightEmissive, createSenatintoriDayNight, senatintoriGlowPoints } from "../games/senatintori-day-night01.mjs";
import { createKarttapohjaBatches, batchLibraryFaces, karttapohjaMaterialSpec, resetKarttapohjaCamera, SENATINTORI_CLOCK_HANDS, clockFaceFrame, clockHandAngles, clockHandWorldDirection, SENATINTORI_KARUSELLI_KESKIPISTE } from "../games/senatintori-karttapohja-adapter01.mjs";
import { drawChurchFacadeTexture, drawCobbleTexture, drawCopperTexture, drawFacadeTexture, drawGraniteTexture, drawRoofTexture, drawSlabTexture, drawTerraceTexture, drawKenttaTexture, redrawKenttaCobbleRect, paintKenttaSoil, SENATINTORI_TEXTURE_TILES } from "../games/senatintori-textures01.mjs";
import { frameKarttapohjaStart } from "../games/senatintori-framing01.mjs";
import { createSenatintoriKarttapohjaMap, KARTTAPOHJA_OBSERVATORY_URL, KARTTAPOHJA_PANEL_DEFAULT_TOP, KARTTAPOHJA_WALK_ARRIVE_M, karttapohjaCameraSafety, karttapohjaCameraPositionFromArc, karttapohjaCameraOcclusionCap, karttapohjaDefaultMini3dLayout, karttapohjaInvulnerabilityScale, karttapohjaJoystickResponse, karttapohjaPovCameraClamp, karttapohjaRecoverPanelPosition, karttapohjaPanelDefaultTopFromTitle, karttapohjaPanelExceedsVisible, karttapohjaSnapWalkTarget, karttapohjaVisibleRect, karttapohjaClampIntoVisibleRect, karttapohjaWalkDirection, readKarttapohjaPrefs, writeKarttapohjaPrefs } from "../games/senatintori-karttapohja-map01.mjs";
import { KARTTAPOHJA_BOXES, karttapohjaBoxVisible, karttapohjaBoxesVisible, readKarttapohjaBoxPrefs, writeKarttapohjaBoxPrefs } from "../games/senatintori-ohjainlaatikot01.mjs";
import { karttapohjaActionMenuItems, karttapohjaDrawerSwipeClose, karttapohjaGridLayout, karttapohjaNarrowLayout, karttapohjaPanelCollapsed, karttapohjaStatusLine, readKarttapohjaValikotPrefs, writeKarttapohjaValikotPrefs } from "../games/senatintori-valikot01.mjs";
import { LOOP_LENGTH, LOOP_STOPS, createTramRun, positionAt } from "../games/senatintori-ratikka-silmukka01.mjs";
import { createVaunu, DOOR_X, DOOR_LEAF_SLIDE_M, TRAM_FLOOR_Y } from "../games/senatintori-ratikka-vaunu01.mjs";
import { kirkkoGroundY, kirkkoPortaatAlueella } from "../games/senatintori-kirkko-portaat01.mjs";
import { createSenatintoriReitti } from "../games/senatintori-reitti01.mjs";
import { SENATINTORI_PELI_KRISTALLIT, SENATINTORI_PELI_KARUSELLI, SENATINTORI_PELI_PORTAAT_ESTE, SENATINTORI_PELI_TASOJA, SENATINTORI_PELI_KORKEAT_KRISTALLIT, peliIsNightLevel, peliFreezeStatus, peliKaruselliNopeus, createPeli, resetPeli, peliStep, peliHudText, peliHudHint, peliMarkers, peliProgress, savePeli, loadPeli } from "../games/senatintori-peli01.mjs";
import { aaniTones, createAani, aaniUnlock, aaniSetMuted, aaniCanPlay } from "../games/senatintori-aani01.mjs";
import { createWizardRenderer } from "./taikuri-render01.mjs";
import { createAngelRenderer } from "./AngelCharacter01.mjs";
import { REAPER_ID, stepReaperCharacter, createReaperRenderer } from "./Viikatemies01.mjs";
import { cloneParts, moveWizard, sitPose, walkPose, idlePose, gripFingers, climbStep, climbPose, isOnCranePlatform, isCabDoorNear, wrapAngle, slewStep, craneDoorAt, isCraneAligned, craneTopPointAt, CRANE_HOOK, hookStep, hookLoadY, CAB_STICK_MAX_TILT_RAD, cabStickTilts, CRANE_LADDER, CRANE_PLATFORM, CRANE_CAB, CRANE_PIVOT, CRANE_WALK_TARGET, CLIMB_START_DISTANCE_M, CRANE_TROLLEY, craneTrolleyOffset, tramLocalToWorld, tramWorldYaw, saveTaikuri, loadTaikuri } from "./taikuri-logic01.mjs";
import { TAIKURI30_ID, resolveInitialCharacterId, buildTaikuri30, spellMix, wandToHand, recenterWandDecorations, bowPose, bowAngle, victoryPose, ripaskaPose, gripFingers30, taikuri30Step, resolveWizardMove, collidesAt, saveTaikuri30, loadTaikuri30, saveLastCharacter, loadLastCharacter } from "./taikuri-3-0-logic01.mjs";
import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs";
import { dugTerrainShade } from "./sandboxTerrainShade.mjs";
import { createKaivuriAuto, kaivuriAutoMarkDig, kaivuriAutoMarkDump, kaivuriAutoStart, kaivuriAutoStop, kaivuriAutoStep } from "./kaivuri-auto01.mjs";
import { KAIVURI_KENTTA_RECT, KAIVURI_KENTTA_STEP_M, KAIVURI_KENTTA_BASE_Y, KAIVURI_PARK, KAIVURI_REMOTE_RANGE_M, KAIVURI_SOIL_CAPACITY_FRONT_M3, KAIVURI_SOIL_BITE_MAX_M, KAIVURI_SOIL_MAX_DEPTH_FRONT_M, KAIVURI_SOIL_BITE_WIDTH_FRONT_M, KAIVURI_SOIL_BITE_RADIUS_X_M, KAIVURI_SOIL_BITE_RADIUS_Z_M, KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD, KAIVURI_SOIL_CAPACITY_REAR_M3, KAIVURI_SOIL_MAX_DEPTH_REAR_M, KAIVURI_SOIL_BITE_WIDTH_REAR_M, KAIVURI_SOIL_BITE_RADIUS_X_REAR_M, KAIVURI_SOIL_BITE_RADIUS_Z_REAR_M, KAIVURI_SOIL_BITE_FILL_REAR, KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD, KAIVURI_SOIL_DUMP_MIN_M3, KAIVURI_DIG_BUTTON_RADIUS_M, KAIVURI_DIG_BUTTON_DEPTH_M, KAIVURI_KENTTA_TEX, KAIVURI_KENTTA_TEX_UPLOAD_MS, kenttaDimensions, sampleKenttaHeights, kenttaHeightAt, alterKenttaHeights, kenttaTexturePx, kenttaDigRect, kenttaSoilDepthF, kaivuriInRemoteRange, kaivuriMoundShape, kaivuriGroundYAt } from "../games/senatintori-kentta01.mjs";

/** Tähtikipinä 3.0:n loitsuun: litteä 5-sakarainen tähti (billboard).
 *  Rakennetaan suoraan kolmioista (VertexData-viuhka keskipisteestä):
 *  MeshBuilder.CreatePolygon tarvitsee earcut-kirjaston, joka ei ole
 *  paketissa — se kaatoi koko sivun käynnistyksen (2026-12-23). */
function buildSpark30(Babylon, scene) {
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
 *  (2026-12-23) — kristalli on se, minkä on pakko näkyä: se on
 *  suuri, sininen ja hehkuva, ja sen päällä on oma sininen valo. */
function buildCrystalGlow30(Babylon, scene) {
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

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#status");
const statusShort = document.querySelector("#statusShort");
const gameHint = document.querySelector("#gameHint");
const errorBox = document.querySelector("#error");
// Rajattu haamukoe: molemmat taikurimallit pois 3D- ja 2D-kartalta.
// Pelin ihmiset/haamut, ratikat ja muu maailma jatkavat normaalia ajoa.
const query = new URLSearchParams(window.location.search);
const hideWizardsForGhostTest = query.get("haamukoe") === "1";
// Erillinen vapaan kameran koe: kamera ei seuraa hahmoa eikä kartan pistettä.
const freeCameraTest = query.get("vapaakamera") === "1";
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
let lastVisibleCount = 0;
// Ohjainlaatikot (2026-12-23, vaihe 2b): .ctrl-box-elementit +
// niiden prefsit (suljettu/irrotettu paikka). Raahaus on
// window-tason pointer-kuuntelijoilla, kuten joystick.
let boxPrefs = readKarttapohjaBoxPrefs(window.localStorage);
const boxElements = new Map();
const boxLastTapAt = new Map();
let boxDrag = null;
// Puhelinvalikot — yhdistelmäuudistus (2026-12-23): oletus 3D
// ensin (laatikko kiinni, paneeli tiivistetty), alareunan
// vetolaatikko + tiivis ruudukko kapealla näytöllä. Leveällä
// vanha asettelu säilyy.
let valikotPrefs = readKarttapohjaValikotPrefs(window.localStorage);
let drawerOpen = valikotPrefs.drawerOpen === true;
let panelExpanded = valikotPrefs.panelExpanded === true;
let narrowLayout = karttapohjaNarrowLayout({ width: window.innerWidth, height: window.innerHeight });
let drawerSwipe = null;

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU = requestedBackend !== "webgl2";
  const { world, batched, summary, craneTopIds, carouselIds } = createKarttapohjaBatches({ excludeCraneTop: true, excludeCarousel: true, excludedGroundRect: KAIVURI_KENTTA_RECT });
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
      // Taikurin askel (määritelty alempana; core.start() vasta
      // mountin lopussa, joten se on silloin olemassa).
      try { stepWizard(); wizardStepError = null; } catch (e) {
        // Virhe talteen diagia varten (ei hiljaista nielemistä):
        // kyydissä juuren jumiutuminen nousupisteeseen näkyy
        // diag.wizard.rootissa ja stepErrorissä (2026-12-18).
        const msg = String(e?.message || e);
        wizardStepErrorCount += 1;
        if (wizardStepError !== msg) {
          wizardStepError = msg;
          console.error("Astral karttapohja: taikurin askel epäonnistui", e);
        }
      }
      if (frameCount % 30 === 0) {
        // Lohkonäkyvyys myös vapaalla kiertämisellä, ei vain
        // näkymänapeista (applyChunkVisibility on määritelty alempana,
        // mutta onFrame käynnistyy vasta core.start():ssa).
        try { applyChunkVisibility(); } catch { /* kamera ei vielä valmis */ }
        lastVisibleCount = scene?.meshes.filter((m) => m.isEnabled?.() && m.metadata?.astral?.karttapohja).length ?? 0;
      }
      // Tilarivi joka ruudulla, ei vain 30 välein — muuten taikurin
      // "nouse ratikkaan!" -vihje jäi roikkumaan ratikan lähdettyä.
      status.textContent = `${backendDetails} · ${Math.round(fps)} FPS · ${summary.meshCount} erää / ${summary.triangleCount} kolmiota · näkyvissä ${lastVisibleCount} erää · lohkot ${world.chunks().length} · aloituskehystys ${framing.candidateId} (${framing.visible}/${framing.total} maamerkkiä)${wizardStatusText()}`;
      // Yhden rivin tila tiivistettyyn infopaneeliin (puhelinvalikot).
      // Seikka-peli (2026-12-23): taso + elämät + kristallit samalla rivillä.
      // Kehityskierros 1: 3.0:n loitsun jäähdytys näkyy HUDissa;
      // V1:llä loitsua ei ole, joten jäähdytystä ei näytetä.
      if (statusShort) statusShort.textContent = karttapohjaStatusLine({ fps, extra: peliHudText(peli, { x: wiz.x, z: wiz.z }, character === TAIKURI30_ID ? { freeze: peliFreezeStatus(peli) } : {}) });
      // Pelin tilannevihje omassa elementissään (korjauskierros 3,
      // kohta h): statusrivin ellipsis söi sen 886 px leveydellä.
      if (gameHint) gameHint.textContent = peliHudHint(peli, { x: wiz.x, z: wiz.z });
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
  if (freeCameraTest) {
    // Korvaa ArcRotateCamera aidolla FreeCamera:lla. Aloituskuva säilyy,
    // mutta kohdepistettä ei siirretä eikä käytetä enää kameran ohjaukseen.
    const orbitCamera = runtime.camera;
    const startPosition = orbitCamera.position.clone();
    const startTarget = orbitCamera.getTarget();
    const freeCamera = new Babylon.FreeCamera("senatintori-free-camera", startPosition, scene);
    freeCamera.setTarget(startTarget);
    freeCamera.minZ = orbitCamera.minZ;
    freeCamera.maxZ = orbitCamera.maxZ;
    freeCamera.fov = orbitCamera.fov;
    freeCamera.inertia = 0;
    scene.activeCamera = freeCamera;
    runtime.camera = freeCamera;
    orbitCamera.detachControl?.();
    orbitCamera.dispose();
  }
  // Karttapohjan mitat (330×290 m) vaativat laajemmat rajat kuin
  // Chase-demon lohikäärmenäkymä: aloituskamera on ~226 m päässä,
  // ja sumu ei saa haalistaa kauemmaista reunaa.
  runtime.camera.upperRadiusLimit = 300;
  runtime.camera.lowerBetaLimit = 0.02;
  // Taikuri (pelattava hahmo): seurantakamera pääsee lähelle
  // (kävely 6 m, ratikassa 1,6 m) — oletusalaraja 60 m estäisi sen.
  runtime.camera.lowerRadiusLimit = 1;
  if (freeCameraTest) {
    // FreeCamera ei käytä orbit-sädettä, beta-rajoja eikä kohdepistettä.
    createFreeCameraControls({ canvas, camera: runtime.camera, Babylon });
  }
  function cameraLookPoint(distance = 100) {
    if (freeCameraTest) {
      const forward = runtime.camera.getDirection(new Babylon.Vector3(0, 0, -1));
      return runtime.camera.position.add(forward.scale(distance));
    }
    return runtime.camera.target;
  }
  // Korjauskierros 2: Babylonin oletus-pan (kahden sormen veto)
  // pois päältä — se siirsi kameran kohteen rajattomasti ja
  // jätti 3D:n harmaaksi tyhjiöksi. Kohteen siirto on 2D-kartan
  // vedolla (onMapPanTo), joka pysyy kartan alueella; 3D-vedolla
  // käännetään (alpha/beta) ja nipistetään (säde) yhä.
  runtime.camera.panningSensibility = 0;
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
    // Lasi (ohjaamon ikkunat): läpinäkyvä materiaali — Babylon
    // piirtää meshin läpinäkyvänä, kun alpha on alle 1.
    if (spec.alpha < 1) material.alpha = spec.alpha;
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

  // Nosturin kääntyvä yläosa (2026-12-19, Mika: "se nostin
  // pitäisi saada kääntymään"): yläosan osat jätettiin värieristä
  // pois (excludeCraneTop) ja asennetaan tässä omina mesheinään
  // TransformNode-solmun alle — solmun kierto maston akselin
  // (-45, 30) ympäri kääntää koko yläosan yhtenä kokonaisuutena
  // (ohjaamo, puomi, vastapuomi, huippu + vetotangot, koukku).
  // Meshit rakennetaan osien omista kasvoista samalla erittelyllä
  // kuin värierät (batchLibraryFaces yhdelle osalle = yksi erä),
  // joten materiaalit ja normaalit ovat samat kuin staattisilla
  // erillä. Kärjet ovat kirjaston maailman koordinaateissa, joten
  // ne on tehtävä solmun suhteen (miinus akseli x/z) — muuten
  // solmun paikka (-45, +30) lisättäisiin kärkiin ja koko
  // yläosa renderöityisi 54 m lounaaseen mastosta eikä pyörisi
  // akselinsa ympäri (todettu NullEngine-kokeella 2026-12-23:
  // koukku (-30,5, 34,9, 30) päätyi (-75,5, 34,9, 60)).
  // Meshejä EI jäädytetä (ne liikkuvat).
  const craneTop = new Babylon.TransformNode("karttapohja-crane-top", scene);
  craneTop.position = new Babylon.Vector3(CRANE_PIVOT.x, 0, CRANE_PIVOT.z);
  const craneTopMeshes = [];
  // Koukun osat (nosto/lasku 2026-12-23): koukku + kuorma siirtyvät
  // jäykästi, vaijerit venyvät, ohjainsauvat kallistuvat kannastaan.
  const craneTrolleyMeshes = [];
  const craneHookMeshes = [];
  const craneLoadMeshes = [];
  const craneCableMeshes = [];
  let craneStickLeft = null;
  let craneStickRight = null;
  {
    const facesById = new Map();
    for (const f of world.faces()) {
      if (!craneTopIds.includes(f.sourceId)) continue;
      if (!facesById.has(f.sourceId)) facesById.set(f.sourceId, []);
      facesById.get(f.sourceId).push(f);
    }
    for (const sourceId of craneTopIds) {
      const partFaces = facesById.get(sourceId);
      if (!partFaces?.length) continue;
      const partBatched = batchLibraryFaces(partFaces);
      for (const bucket of partBatched.buckets) {
        const mesh = new Babylon.Mesh(`karttapohja-crane-top-${craneTopMeshes.length}`, scene);
        const vertexData = new Babylon.VertexData();
        // Kärjet akselin suhteen (x/z miinus pivot, y ennallaan).
        const positions = bucket.positions.slice();
        for (let i = 0; i < positions.length; i += 3) {
          if (sourceId === "senatintori:square:crane:jib-truss") {
            // Pidennä työpuomi noin 52 metriin ja tasaa se vaakasuoraan.
            // Tornin korkeus ei muutu: ristikko pysyy y=44,2 m tasossa,
            // ja kärki ulottuu noin x=3 m:iin torin keskelle.
            const worldX = positions[i];
            const oldCenterY = 37.975 + (worldX + 48.94) * 0.301;
            const scale = 52 / 19.47;
            positions[i] = -48.94 + (worldX + 48.94) * scale - CRANE_PIVOT.x;
            positions[i + 1] = 44.2 + (positions[i + 1] - oldCenterY);
          } else {
            positions[i] -= CRANE_PIVOT.x;
          }
          positions[i + 2] -= CRANE_PIVOT.z;
        }
        vertexData.positions = positions;
        vertexData.normals = bucket.normals.slice();
        vertexData.indices = bucket.indices.slice();
        if (bucket.uvs?.length) vertexData.uvs = bucket.uvs.slice();
        vertexData.applyToMesh(mesh, false);
        mesh.material = bucketMaterial(scene, bucket, bucketTexture(scene, bucket));
        mesh.isPickable = false;
        mesh.parent = craneTop;
        mesh.metadata = { astral: { craneTop: true, sourceId } };
        craneTopMeshes.push(mesh);
        if (sourceId === "senatintori:square:crane:trolley") craneTrolleyMeshes.push(mesh);
        if (sourceId === "senatintori:square:crane:hook") craneHookMeshes.push(mesh);
        else if (sourceId === "senatintori:square:crane:load") craneLoadMeshes.push(mesh);
        else if (sourceId.startsWith("senatintori:square:crane:cable")) craneCableMeshes.push(mesh);
        else if (sourceId === "senatintori:square:crane:cab:stick:left") craneStickLeft = mesh;
        else if (sourceId === "senatintori:square:crane:cab:stick:right") craneStickRight = mesh;
      }
    }
  }
  // Ohjainsauvat kallistuvat kantapisteensä ympäri (setPivotPoint):
  // kanta on tikun alareunan keskipiste kirjaston mitoista
  // (akselin suhteen, kuten kärjetkin).
  function craneStickPivot(id) {
    const o = world.objects().find((oo) => oo.sourceId === id);
    if (!o) return null;
    return new Babylon.Vector3(
      (o.bounds.min[0] + o.bounds.max[0]) / 2 - CRANE_PIVOT.x,
      o.bounds.min[1],
      (o.bounds.min[2] + o.bounds.max[2]) / 2 - CRANE_PIVOT.z);
  }
  {
    const leftPivot = craneStickPivot("senatintori:square:crane:cab:stick:left");
    if (craneStickLeft && leftPivot) craneStickLeft.setPivotPoint(leftPivot);
    const rightPivot = craneStickPivot("senatintori:square:crane:cab:stick:right");
    if (craneStickRight && rightPivot) craneStickRight.setPivotPoint(rightPivot);
  }
  // Koukku + kuorma + vaijerit seuraavat koukun korkeutta (dy =
  // poikkeama alkuasennosta): koukku/kuorma siirtyvät jäykästi,
  // vaijerit venyvät vaunun alapinnan (42,65) ja koukkuplokin
  // yläreunan väliin. Skaalaus meshin origon (0,0,0) ympäri +
  // siirto pitää yläpään kiinni vaunussa: s·42,65 + p = 42,65
  // ja s·35,35 + p = 35,35 + dy.
  function applyCraneHook(dy) {
    for (const m of craneHookMeshes) m.position.y = dy;
    for (const m of craneLoadMeshes) m.position.y = dy;
    const s = (CRANE_HOOK.cableLen - dy) / CRANE_HOOK.cableLen;
    const p = CRANE_HOOK.cableTopY * dy / CRANE_HOOK.cableLen;
    for (const m of craneCableMeshes) { m.scaling.y = s; m.position.y = p; }
  }
  // Kelkka, vaijerit, koukku ja kuorma siirtyvät yhtenä kokonaisuutena
  // puomin paikallisella X-akselilla; craneTop kiertää ne yhdessä puomin kanssa.
  function applyCraneTrolley(offsetM) {
    for (const m of craneTrolleyMeshes) m.position.x = offsetM;
    for (const m of craneCableMeshes) m.position.x = offsetM;
    for (const m of craneHookMeshes) m.position.x = offsetM;
    for (const m of craneLoadMeshes) m.position.x = offsetM;
  }

  // Karuselli herää henkiin (kehityskierros 1, Mika 2026-12-23
  // 20:46): pyörivä osa (pylväät, hevoset, vanne, katto)
  // TransformNode-solmun alla keskiakselin (14,94, 10,94)
  // ympäri — sama malli kuin nosturin yläosa (kärjet
  // keskipisteen suhteen, lava + keskipylväs jäävät
  // staattisiin eriin). Pyörimisnopeus + valo skaalautuvat
  // pelin edistymisellä (peliKaruselliNopeus / peliProgress);
  // 13/13 = täysi vauhti + valot. Meshejä EI jäädytetä.
  const carouselNode = new Babylon.TransformNode("karttapohja-carousel", scene);
  carouselNode.position = new Babylon.Vector3(SENATINTORI_KARUSELLI_KESKIPISTE.x, 0, SENATINTORI_KARUSELLI_KESKIPISTE.z);
  const carouselLight = new Babylon.PointLight("carousel-light", new Babylon.Vector3(SENATINTORI_KARUSELLI_KESKIPISTE.x, 6, SENATINTORI_KARUSELLI_KESKIPISTE.z), scene);
  carouselLight.diffuse = new Babylon.Color3(1, 0.8, 0.45);
  carouselLight.intensity = 0;
  carouselLight.range = 20;
  let carouselAngle = 0;
  {
    const facesById = new Map();
    for (const f of world.faces()) {
      if (!carouselIds.includes(f.sourceId)) continue;
      if (!facesById.has(f.sourceId)) facesById.set(f.sourceId, []);
      facesById.get(f.sourceId).push(f);
    }
    for (const sourceId of carouselIds) {
      const partFaces = facesById.get(sourceId);
      if (!partFaces?.length) continue;
      const partBatched = batchLibraryFaces(partFaces);
      for (const bucket of partBatched.buckets) {
        const mesh = new Babylon.Mesh(`karttapohja-carousel-${sourceId}`, scene);
        const vertexData = new Babylon.VertexData();
        // Kärjet keskipisteen suhteen (x/z miinus keskus, y ennallaan).
        const positions = bucket.positions.slice();
        for (let i = 0; i < positions.length; i += 3) {
          positions[i] -= SENATINTORI_KARUSELLI_KESKIPISTE.x;
          positions[i + 2] -= SENATINTORI_KARUSELLI_KESKIPISTE.z;
        }
        vertexData.positions = positions;
        vertexData.normals = bucket.normals.slice();
        vertexData.indices = bucket.indices.slice();
        if (bucket.uvs?.length) vertexData.uvs = bucket.uvs.slice();
        vertexData.applyToMesh(mesh, false);
        mesh.material = bucketMaterial(scene, bucket, bucketTexture(scene, bucket));
        mesh.isPickable = false;
        mesh.parent = carouselNode;
        mesh.metadata = { astral: { carousel: true, sourceId } };
      }
    }
  }

  // Kirjaston 3 korkeaa kristallia (kehityskierros 1): niiden
  // kasvot ovat valmiiksi pois staattisista eristä (laji
  // "crystal" on KARTTAPOHJA_EXCLUDED_KINDSissa), joten ne
  // rakennetaan tässä omina mesheinään — muuten koukulla
  // kerättäviä kristalleja ei näkyisi lainkaan. Koukulla
  // kerätty piilotetaan (syncPeliMeshes); kupoli jää aina
  // näkyviin (ulottumattomissa). Ei solmua (maailman
  // koordinaatit, ei pyörimistä).
  const highCrystalMeshes = [];
  {
    const facesById = new Map();
    for (const f of world.faces()) {
      if (!f.sourceId.startsWith("senatintori:crystal:")) continue;
      if (!facesById.has(f.sourceId)) facesById.set(f.sourceId, []);
      facesById.get(f.sourceId).push(f);
    }
    for (const def of SENATINTORI_PELI_KORKEAT_KRISTALLIT) {
      const sourceId = def.sourceId;
      const partFaces = facesById.get(sourceId);
      if (!partFaces?.length) continue;
      const partBatched = batchLibraryFaces(partFaces, { excludedKinds: [] });
      for (const bucket of partBatched.buckets) {
        const mesh = new Babylon.Mesh(`karttapohja-high-crystal-${def.id}`, scene);
        const vertexData = new Babylon.VertexData();
        vertexData.positions = bucket.positions.slice();
        vertexData.normals = bucket.normals.slice();
        vertexData.indices = bucket.indices.slice();
        if (bucket.uvs?.length) vertexData.uvs = bucket.uvs.slice();
        vertexData.applyToMesh(mesh, false);
        mesh.material = bucketMaterial(scene, bucket, bucketTexture(scene, bucket));
        mesh.isPickable = false;
        mesh.metadata = { astral: { highCrystal: def.id, sourceId } };
        highCrystalMeshes.push({ mesh, def });
      }
    }
  }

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
      // Ikkunat (sivut + etu + ovien lasit): läpinäkyvä lasi,
      // sama alpha 0,3 kuin ohjaamon lasi — korin ikkunakaista
      // on auki, joten lasin takaa näkyy sisustus (ja sisältä ulos).
      if (key === "window") {
        mat.alpha = 0.3;
        mat.specularColor = new Babylon.Color3(0.5, 0.5, 0.5);
        mat.specularPower = 64;
      }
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
      if (part.door) {
        // Ovilehden kaikki 3 osaa (ala + lasi + ylä) liukuvat
        // yhdessä — lasiosa on kind "window", joten keräys
        // tehdään door-tiedon, ei kindin, perusteella.
        doorMeshes.push({ mesh, closedX: part.door.closedX, slide: part.door.leaf * DOOR_LEAF_SLIDE_M, offset: 0 });
      }
    }
    trams.push({ key, tramId: vaunu.tramId, run: createTramRun(startS), root, doorMeshes, vaunu });
  }
  let tramLastTick = Date.now();
  function stepTrams() {
    const now = Date.now();
    // dt-raja 5 s (korjauskierros 3, kohta f): 0,5 s katkaisi
    // ratikan ajan taustalla (ajastin kuristuu ~1 s välein, joten
    // jokainen askel eteni vain 0,5 s — ratikka kulki puolella
    // nopeudella eikä saapunut 123 s odotuksessa). step(dt)
    // pysähtyy pysäkille isollakin askeleella, joten 5 s on
    // turvallinen.
    const dt = Math.min(Math.max((now - tramLastTick) / 1000, 0), 5);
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
  // "Nouse ratikkaan" -nappi (2026-12-23 korjauskierros, kohta C):
  // updateWizardButtons() kutsuttiin vain tapahtumista, joten nappi
  // ilmestyi/kadosi sattumanvaraisesti ratikan saapuessa/lähtiessä.
  // Ratikan 100 ms askel päivittää napit — nousuikkuna (dwell)
  // näkyy ja katoaa ajallaan. updateWizardButtons on nostettu
  // funktiomäärittely, joten sen kutsu ajastimesta on turvallinen.
  const tramTimer = setInterval(() => { stepTrams(); updateWizardButtons(); }, 100);

  // --- Taikuri: ensimmäinen pelattava hahmo kartalla (2026-12-18) ---
  // Luonnollisen kokoinen (1,70 m, sama malli kuin pelattavassa
  // esikatselussa), kävelee torilla WASD/nuolet/joystick, kamera
  // seuraa. Pysäkillä voi nousta pysähtyneeseen ratikkaan (ovet
  // auki) ja istua penkille; kyydissä taikuri liikkuu ratikan
  // mukana, ja pysäkillä voi poistua. Malli tulee Astralin omista
  // mallimoduuleista (ladataan klassisina skripteinä HTML:ssä,
  // kuten taikurin esikatselussa); jos ne puuttuvat, kartta toimii
  // ilman taikuria.
  const WIZARD_GROUND_Y = 0.06; // torin/kadun pinta (laituri 0,28 m)
  const WIZARD_START = { x: 20, z: 46 }; // H0405-pysäkin laiturilla
  const BOARD_DISTANCE_M = 4.5; // kuinka lähellä ovea pitää olla noustakseen (korjauskierros 3: 3 m ei riittänyt — lähin ovi on 3,70 m laiturin keskeltä, joten keskellä seisonut taikuri ei voinut nousta koskaan)
  const WIZARD_FOLLOW_RADIUS_WALK = 9;
  const WIZARD_FOLLOW_RADIUS_RIDE = 1.6;
  // Seurantaetäisyyden tavoite (korjauskierros 5, kohta 5):
  // okkluusio veti säteen 2–4 m:iin eikä mikään palauttanut
  // sitä 9 m:iin (tarkistaja mittasi 4–6 m) — turvaverkko vain
  // rajaa [6,15]. Käyttäjän zoomi (pinch/wheel muuttaa sädettä
  // suoraan) omaksutaan uudeksi tavoitteeksi, jotta palautus ei
  // taistele tietoista zoomia vastaan.
  let cameraFollowTargetRadius = WIZARD_FOLLOW_RADIUS_WALK;
  let lastCameraRadiusWritten = null; // viimeksi kirjoitettu säde
  const wizardModel = {
    A08a: window.AstralAttachmentD08a,
    D16ZB: window.AstralMagicianModelD16ZB,
    D16W: window.AstralMagicianHandsD16W,
    D16V: window.AstralMagicianD16V,
    City: window.AstralCity,
  };
  const wizardModelOk = Object.values(wizardModel).every(Boolean);
  if (!wizardModelOk) {
    console.error("Astral karttapohja: taikurin mallitiedosto puuttuu, kartta ilman taikuria.");
  }
  const wizardMaterials = new Map();
  function wizardMaterial(color) {
    const key = color || "#888888";
    if (!wizardMaterials.has(key)) {
      const m = new Babylon.StandardMaterial("karttapohja-wizard-mat-" + wizardMaterials.size, scene);
      m.diffuseColor = Babylon.Color3.FromHexString(key);
      m.specularColor = new Babylon.Color3(0, 0, 0);
      m.backFaceCulling = false;
      wizardMaterials.set(key, m);
    }
    return wizardMaterials.get(key);
  }
  let wizardRendererV1 = null;
  let wizardRenderer30 = null;
  const reaperRenderer = createAngelRenderer(Babylon, scene); // nykyinen pelaajahahmo on enkeli
  const reaperPassengerRenderer = createReaperRenderer(Babylon, scene);
  reaperPassengerRenderer.root.setEnabled(false);
  let wizardRenderer = reaperRenderer;
  let spark30 = null;
  let sparkLight30 = null;
  let crystalGlow30 = null;
  let crystalLight30 = null;
  if (wizardModelOk) {
    wizardRendererV1 = createWizardRenderer(Babylon, scene, wizardModel, wizardMaterial);
    const parts30 = buildTaikuri30(wizardModel);
    wizardRenderer30 = createWizardRenderer(Babylon, scene, wizardModel, wizardMaterial, parts30.wizard, { hatRing: true });
    for (const r of [wizardRendererV1, wizardRenderer30]) {
      for (const { mesh } of r.wizardMeshes) {
        mesh.isPickable = false;
        mesh.metadata = { astral: { wizard: true } };
      }
    }
    // Tähtikipinä 3.0:n loitsuun (sama kuin pelattavassa esikatselussa).
    spark30 = buildSpark30(Babylon, scene);
    sparkLight30 = new Babylon.PointLight("spark-light", new Babylon.Vector3(0, 1, 0), scene);
    sparkLight30.diffuse = new Babylon.Color3(1, 0.85, 0.4);
    sparkLight30.intensity = 0;
    sparkLight30.range = 3;
    // Kristallihehku sauvan kärkeen (loitsun luettava visuaali).
    crystalGlow30 = buildCrystalGlow30(Babylon, scene);
    crystalLight30 = new Babylon.PointLight("crystal-light", new Babylon.Vector3(0, 1, 0), scene);
    crystalLight30.diffuse = new Babylon.Color3(0.3, 0.6, 1);
    crystalLight30.intensity = 0;
    crystalLight30.range = 3;
  }
  // Seikka-peli (2026-12-23): kristallit + ihmiset 3D:ssä.
  // Kristalli = hehkuva oktaedri (sama CreatePolyhedron type 1
  // kuin loitsun kristallihehku — ei earcutia). Ihminen =
  // yksinkertainen hahmo kirjaston henkilön väreillä (vartalo +
  // pää, ei ulkoista mallinnusta). Meshit luodaan kerran;
  // syncPeliMeshes päivittää ne joka askeleella pelitilasta.
  const peliCrystalMeshes = [];
  const peliPeopleMeshes = [];
  // Palautusmajakan leijuva oktaedri (korjauskierros 3, kohta c):
  // pyörii syncPeliMeshesissä kristallien tapaan.
  let peliBeaconGem = null;
  function peliHexColor(hex) {
    const n = parseInt(String(hex || "#ffffff").slice(1), 16);
    return new Babylon.Color3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
  for (const c of SENATINTORI_PELI_KRISTALLIT) {
    const mesh = Babylon.MeshBuilder.CreatePolyhedron(`peli-kristalli-${c.id}`, { type: 1, size: 0.35 }, scene);
    const mat = new Babylon.StandardMaterial(`peli-kristalli-mat-${c.id}`, scene);
    const col = peliHexColor(c.color);
    mat.diffuseColor = col;
    mat.emissiveColor = col.scale(0.9);
    mat.specularColor = new Babylon.Color3(0, 0, 0);
    mat.alpha = 0.95;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.position = new Babylon.Vector3(c.x, c.y + 1.2, c.z);
    mesh.setEnabled(false);
    peliCrystalMeshes.push({ mesh, def: c });
  }
  // Palautusmajakka karusellin kohdalla (korjauskierros 2):
  // tarkistaja ei löytänyt karusellia kartalta eikä 3D:stä,
  // eikä palautus lauennut kertaakaan. Kultainen rengas
  // (halkaisija 4 m = palautussäde) + läpikuultava pylväs
  // (8 m) merkitsevät palautuspisteen kauas näkyvästi.
  // Rengas y 0,5: lavan päällä 0,4, joten se ei uppoa lavaan.
  // Korjauskierros 3, kohta (c): tarkistaja ei nähnyt MITÄÄN
  // näistä — rengas on matalalta sivusta lähes näkymätön
  // (ohut torus y 0,5) ja pylväs (0,5 m, alpha 0,35) piiloutuu
  // karusellin katon alle (katto y 3,4–5,3 peittää keskikohdan).
  // Pylväs leveämmäksi (1,2 m), läpinäkymättömämmäksi (0,6) ja
  // korkeammaksi (10 m), pystysuora kultainen rengas + leijuva
  // kultainen oktaedri katon yläpuolelle — majakka näkyy aina,
  // myös ilman kannettua kristallia.
  {
    const beaconMat = new Babylon.StandardMaterial("peli-palautus-mat", scene);
    const beaconCol = peliHexColor("#e7bd6b");
    beaconMat.diffuseColor = beaconCol;
    beaconMat.emissiveColor = beaconCol.scale(0.9);
    beaconMat.specularColor = new Babylon.Color3(0, 0, 0);
    const ring = Babylon.MeshBuilder.CreateTorus("peli-palautus-rengas", { diameter: 4, thickness: 0.15 }, scene);
    ring.material = beaconMat;
    ring.isPickable = false;
    ring.rotation.x = Math.PI / 2;
    ring.position = new Babylon.Vector3(SENATINTORI_PELI_KARUSELLI.x, 0.5, SENATINTORI_PELI_KARUSELLI.z);
    const pillarMat = new Babylon.StandardMaterial("peli-palautus-pylvas-mat", scene);
    pillarMat.diffuseColor = beaconCol;
    pillarMat.emissiveColor = beaconCol.scale(0.9);
    pillarMat.specularColor = new Babylon.Color3(0, 0, 0);
    pillarMat.alpha = 0.6;
    const pillar = Babylon.MeshBuilder.CreateCylinder("peli-palautus-pylvas", { height: 10, diameter: 1.2 }, scene);
    pillar.material = pillarMat;
    pillar.isPickable = false;
    pillar.position = new Babylon.Vector3(SENATINTORI_PELI_KARUSELLI.x, 5.5, SENATINTORI_PELI_KARUSELLI.z);
    // Pystysuora rengas (katon yläpuolelle, näkyy sivusta) +
    // leijuva oktaedri (pyörii syncPeliMeshesissä).
    const vRing = Babylon.MeshBuilder.CreateTorus("peli-palautus-pystyrengas", { diameter: 4, thickness: 0.15 }, scene);
    vRing.material = beaconMat;
    vRing.isPickable = false;
    vRing.position = new Babylon.Vector3(SENATINTORI_PELI_KARUSELLI.x, 7.5, SENATINTORI_PELI_KARUSELLI.z);
    const beaconGem = Babylon.MeshBuilder.CreatePolyhedron("peli-palautus-kristalli", { type: 1, size: 0.7 }, scene);
    beaconGem.material = beaconMat;
    beaconGem.isPickable = false;
    beaconGem.position = new Babylon.Vector3(SENATINTORI_PELI_KARUSELLI.x, 10.5, SENATINTORI_PELI_KARUSELLI.z);
    peliBeaconGem = beaconGem;
  }
  const PELI_IHMINEN_VARIT = ["#2e4a7a", "#6b4a2f", "#4a4a52", "#3f6b3a", "#7a2e3f", "#2f4a5a"];
  for (let i = 0; i < PELI_IHMINEN_VARIT.length; i++) {
    const body = Babylon.MeshBuilder.CreateCylinder(`peli-ihminen-${i}-vartalo`, { height: 1.1, diameterTop: 0.38, diameterBottom: 0.45 }, scene);
    const head = Babylon.MeshBuilder.CreateSphere(`peli-ihminen-${i}-paa`, { diameter: 0.3 }, scene);
    const bodyMat = new Babylon.StandardMaterial(`peli-ihminen-mat-${i}`, scene);
    bodyMat.diffuseColor = peliHexColor(PELI_IHMINEN_VARIT[i]);
    bodyMat.specularColor = new Babylon.Color3(0, 0, 0);
    const headMat = new Babylon.StandardMaterial(`peli-ihminen-paa-mat-${i}`, scene);
    headMat.diffuseColor = new Babylon.Color3(0.79, 0.63, 0.53); // ihonväri (kuten kirjaston ihmiset)
    headMat.specularColor = new Babylon.Color3(0, 0, 0);
    body.material = bodyMat;
    head.material = headMat;
    body.isPickable = false;
    head.isPickable = false;
    // Jäädytysvisualisointi (korjauskierros 3, kohta i): sininen
    // vartalo ei erotu, koska ihmiset ovat muutenkin sinisiä
    // sylintereitä — jäässä olevalle valkoinen jäärengas jalkojen
    // ympärille + valkoinen timantti pään yläpuolelle (näkyvät
    // vain jäädytyksen ajan, syncPeliMeshes ohjaa).
    const iceMat = new Babylon.StandardMaterial(`peli-ihminen-jaa-mat-${i}`, scene);
    iceMat.diffuseColor = new Babylon.Color3(0.9, 0.97, 1);
    iceMat.emissiveColor = new Babylon.Color3(0.7, 0.9, 1);
    iceMat.specularColor = new Babylon.Color3(0, 0, 0);
    const iceRing = Babylon.MeshBuilder.CreateTorus(`peli-ihminen-${i}-jaati`, { diameter: 0.9, thickness: 0.08 }, scene);
    iceRing.material = iceMat;
    iceRing.isPickable = false;
    iceRing.rotation.x = Math.PI / 2;
    iceRing.setEnabled(false);
    const iceGem = Babylon.MeshBuilder.CreatePolyhedron(`peli-ihminen-${i}-jaatimantti`, { type: 1, size: 0.18 }, scene);
    iceGem.material = iceMat;
    iceGem.isPickable = false;
    iceGem.setEnabled(false);
    peliPeopleMeshes.push({ body, head, iceRing, iceGem });
  }
  // Törmäysaineisto kerran (ei joka ruutu): kirjaston estäjät.
  const wizardObstacles = world.obstacles();
  // Maan pinnat kirjastodatasta (korjauskierros 3): karusellin
  // lava (0,4 m), patsasjalusta (0,5/1,02 m) ja karusellin
  // keskipylväs (3,7 m) — groundYAt palautti aiemmin aina
  // 0,06, joten taikuri leikkasi lavan/jalustan läpi. Järjestys
  // korkeimman mukaan (sisäkkäiset: jalusta-1 jalustan 0
  // sisällä, pylväs lavan sisällä).
  const groundSurfaces = wizardObstacles
    .filter((o) => [
      "senatintori:square:statue-base:1",
      "senatintori:square:statue-base:0",
      "senatintori:square:carousel:column",
      "senatintori:square:carousel:platform",
    ].includes(o.sourceId || o.id))
    .map((o) => ({ x0: o.min[0], x1: o.max[0], z0: o.min[2], z1: o.max[2], y: o.max[1] }))
    .sort((a, b) => b.y - a.y);
  // Kävelyreititys (korjauskierros 3, kohta a): 2D-kartan
  // pitkän painalluksen suora viiva pysähtyi rakennuksen
  // seinään (tasku 17,22) — reititin kiertää seinät A*:lla.
  // groundYAt on funktiomäärittely (nostettu), joten sen
  // käyttö tässä on turvallista — ensimmäinen reititys
  // tapahtuu vasta käyttäjän toimesta.
  const wizardReitti = createSenatintoriReitti({
    colliders: wizardObstacles,
    groundYAt,
    stairsAt: kirkkoPortaatAlueella,
  });
  // Kameran ja taikurin väliin jäävät pylväät (korjauskierros 3,
  // kohta b): lampun pylväät + ratikkapysäkkien tolpat —
  // katukalusteita, eivät törmääjiä, mutta ne peittivät
  // taikurin kokonaan kamerasta (19–20, 33–35).
  const cameraPoles = wizardObstacles
    .filter((o) => o.kind === "lamp-post" || (o.kind === "tram-stop" && /post/.test(o.id || o.sourceId || "")))
    .map((o) => ({
      x: (o.min[0] + o.max[0]) / 2, z: (o.min[2] + o.max[2]) / 2,
      r: Math.max(o.max[0] - o.min[0], o.max[2] - o.min[2]) / 2,
      y0: o.min[1], h: o.max[1] - o.min[1],
    }));
  // Rakennuslaatikot kameran okkluusiokattoon (korjauskierros 6,
  // kohta 7): pylväät eivät riitä — rakennukset/ratikat
  // peittivät taikurin ilman kamerareaktiota.
  const buildingBoxes = wizardObstacles
    .filter((o) => o.kind === "building" || o.kind === "fill-block")
    .map((o) => ({ min: o.min, max: o.max }));
  // Seikka-peli (2026-12-23): tila tallenteesta tai uusi peli
  // (taso 1, 3 elämää). Molemmat hahmot pelaavat samalla
  // pelitilalla; tila tallentuu hahmon tallennuksen yhteyteen
  // (saveProgress30/saveProgressV1). Ihmiset käyttävät
  // kirjaston estäjiä + portaiden sulkua (eivät portaille).
  let peli = loadPeli(window.localStorage) || createPeli();
  const peliPeopleColliders = [...wizardObstacles, SENATINTORI_PELI_PORTAAT_ESTE];
  // Taikurin Kaivurin muokattava kenttä (2026-12-31): kentän tila
  // luodaan alempana (roadsterin jälkeen); ennen sitä kenttää ei
  // ole, joten korkeus on null. Funktio on nostettu, jotta sekä
  // peliGroundYAt (ihmiset) että groundYAt (taikuri) voivat
  // käyttää sitä viimeisenä vaihtoehtonaan.
  let kaivuriKentta = null;
  function kenttaGroundYAt(x, z) {
    if (!kaivuriKentta) return null;
    return kenttaHeightAt(kaivuriKentta.heights, kaivuriKentta.dims, KAIVURI_KENTTA_RECT, x, z);
  }
  // Ihmisten maan korkeus: ratikkalaiturit 0,28 m, muualla 0,06 m.
  // Portaita ei ole (käytävä on suljettu), eikä nosturin tasannetta
  // (sinne ei ole kävelyreittiä maasta).
  function peliGroundYAt(x, z) {
    for (const stop of LOOP_STOPS) {
      const p = stop.platform;
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p.y;
    }
    return kenttaGroundYAt(x, z) ?? WIZARD_GROUND_Y;
  }
  // Seikka-pelin äänet (kehityskierros 1): syntetisoidut WebAudio-
  // äänet, ei tiedostoja. AudioContext luodaan vasta ensimmäisestä
  // käyttäjän eleestä (autoplay-sääntö); mykistys tallentuu
  // localStorageen. playAani on no-op, jos äänet ovat lukossa
  // tai mykistetty.
  const aaniState = createAani();
  try { if (window.localStorage?.getItem("senatintori-aani-mykistetty") === "1") aaniSetMuted(aaniState, true); } catch (_) { /* tallennus ei saatavilla */ }
  let audioCtx = null;
  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume?.();
    aaniUnlock(aaniState);
    return audioCtx;
  }
  function playAani(name) {
    if (!aaniCanPlay(aaniState)) return false;
    const tones = aaniTones(name);
    if (!tones) return false;
    const ctx = ensureAudio();
    if (!ctx) return false;
    const t0 = ctx.currentTime + 0.01;
    for (const tone of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type || "sine";
      osc.frequency.setValueAtTime(tone.f, t0 + tone.delay);
      if (Number.isFinite(tone.f2)) osc.frequency.linearRampToValueAtTime(tone.f2, t0 + tone.delay + tone.t);
      gain.gain.setValueAtTime(0, t0 + tone.delay);
      gain.gain.linearRampToValueAtTime(tone.g, t0 + tone.delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + tone.delay + tone.t);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + tone.delay);
      osc.stop(t0 + tone.delay + tone.t + 0.05);
    }
    return true;
  }
  function updateMuteBtn() {
    const btn = document.querySelector("#muteBtn");
    if (!btn) return;
    btn.textContent = aaniState.muted ? "🔇" : "🔊";
    btn.setAttribute("aria-label", aaniState.muted ? "Poista äänten mykistys" : "Mykistä äänet");
    btn.setAttribute("aria-pressed", aaniState.muted ? "true" : "false");
  }
  const muteBtn = document.querySelector("#muteBtn");
  if (muteBtn) muteBtn.addEventListener("click", () => {
    ensureAudio();
    const muted = aaniSetMuted(aaniState, !aaniState.muted);
    try { window.localStorage?.setItem("senatintori-aani-mykistetty", muted ? "1" : "0"); } catch (_) { /* tallennus ei saatavilla */ }
    updateMuteBtn();
  });
  updateMuteBtn();
  window.addEventListener("pointerdown", ensureAudio);
  window.addEventListener("keydown", ensureAudio);
  // Hahmon valinta + tallennus (Taikuri 3.0, 2026-12-22; V1 2026-12-23
  // korjauskierros, kohta F): hahmo ja paikka säilyvät
  // uudelleenlatauksessa — V1:llä oma avain "taikuri", 3.0:lla
  // "taikuri-3-0". Nykyisen hahmon tallenne (jos on), muuten
  // toisen hahmon tallenne (sijainti jaetaan hahmojen kesken),
  // muuten aloituspaikka. Ennen korjausta V1:llä ei ollut
  // tallennusta lainkaan, joten sen lataus palautti aina
  // aloituspaikkaan, kun taas 3.0 palautti tallennetun paikan.
  const saved30 = wizardModelOk ? loadTaikuri30(window.localStorage) : null;
  const savedV1 = wizardModelOk ? loadTaikuri(window.localStorage) : null;
  // ?hahmo=taikuri-3-0 (etusivun "Uusi taikuri" -kortti) valitsee suoraan
  // uuden taikurin; muuten viimeksi pelattu, muuten 3.0 (oletushahmo
  // 2026-12-25, Mika: kamera seuraa 3.0:aa pelin käynnistyksessä).
  // (Korjauskierros 2: ilman viimeksi pelattua V1 palautui 3.0:ksi,
  // koska tallennettu 3.0 voitti aina — ja paikka luettiin väärästä tallenteesta.)
  const requestedCharacter = new URLSearchParams(window.location.search).get("hahmo");
  let character = resolveInitialCharacterId(saved30, requestedCharacter, loadLastCharacter(window.localStorage)); // Oletus Taikuri 3.0 (Mika 2026-12-25); Viikatemies valitaan erikseen napista.
  const saved = character === TAIKURI30_ID ? (saved30 || savedV1) : (savedV1 || saved30);
  let spellsCast = saved30?.spells || 0;
  let emotesUsed = saved30?.emotes || 0;
  let lastSave30 = 0;
  let lastSaveV1 = 0;
  // Tila: mode 'walk' | 'drive' | 'ride' | 'climb' |
  // 'cab' | 'fly'; ride: tramKey + seat (vaunun paikallinen
  // istuin [x, z], lattia TRAM_FLOOR_Y); climb: y = jalkojen korkeus tikkailla,
  // onPlatform = taikuri seisoo nosturin tasanteella (y 40,25 m).
  // 3.0:n lisäkentät: y = hypyn korkeus maan yläpuolella, vy, airborne, action.
  let wiz = { x: WIZARD_START.x, z: WIZARD_START.z, yaw: ROADSTER_START.yaw, mode: "walk", tramKey: null, seat: null, moving: false, onPlatform: false, inCab: false, y: WIZARD_GROUND_Y, vy: 0, airborne: false, action: null };
  const roadster = createTaikuriRoadster(Babylon, scene, ROADSTER_START);
  let roadsterState = { ...ROADSTER_START, speed: 0 };
  let vehicleExitRequested = false;
  const vehicleActionBtn = document.querySelector("#vehicleActionBtn");

  // --- Taikurin Kaivuri pelissä (2026-12-31, Mika: "Raksa oli
  // testi alusta kaivinkoneelle, joka on tarkoitus tulla peliin
  // taikurin ohjattavaksi ajoneuvoksi auton ja torninosturin
  // rinnalle") ---
  // Koko kenttä on muokattavaa maata (EI laikkua): korkeuskenttä
  // kattaa aukion avoimen maan (x -115..115, z -94..48, 1 m
  // ruudukko, 33 033 kärkeä). Korkeudet on alustettu kirjaston
  // maan korkeuksista (games/senatintori-kentta01.mjs), ja
  // kirjaston maanpinta on piilotettu kentän alueelta
  // (excludedGroundRect yllä), jotta korkeuskenttä ON maanpinta
  // eikä z-taistele. Kaivu on sallittu kaikkialla kentällä —
  // myös rakennusten, radan, kojujen ja portaiden alta (Mika
  // 2026-12-31 18:11; painovoima/romahdus on myöhempi vaihe).
  // Takapään 5 joystickia EIVÄT kuulu tähän työhön — ne ovat
  // seuraava askel (Raksassa ne on jo portattu, pelisivulle ne
  // tuodaan erikseen). Torninosturin ohjaus on koskematon.
  const kaivuriKenttaDims = kenttaDimensions();
  const kaivuriSampled = sampleKenttaHeights(world);
  kaivuriKentta = {
    heights: kaivuriSampled.heights,
    heightsOriginal: kaivuriSampled.heights.slice(),
    dims: kaivuriSampled.dims,
    dirty: false,
    mesh: null,
    positions: null,
    normals: null,
    indices: null,
    vertexGrid: null,
    // Maatekstuuri (laatoittamaton, yksi kangas): textureRect on
    // kaivun likainen ruudukkoalue, joka maalataan uudelleen
    // flushissa; textureDirty odottaa kuristettua päivitystä.
    texture: null,
    textureCtx: null,
    textureRect: null,
    textureDirty: false,
    lastTexUpload: 0,
  };
  {
    const dims = kaivuriKenttaDims;
    const mesh = Babylon.MeshBuilder.CreateGround("taikurin-kaivuri-kentta", {
      width: dims.width, height: dims.height,
      subdivisionsX: dims.nx - 1, subdivisionsY: dims.nz - 1, updatable: true,
    }, scene);
    mesh.position.set(dims.cx, KAIVURI_KENTTA_BASE_Y, dims.cz);
    mesh.isPickable = false;
    mesh.metadata = { astral: { kaivuriKentta: true } };
    const positions = mesh.getVerticesData(Babylon.VertexBuffer.PositionKind);
    const normals = mesh.getVerticesData(Babylon.VertexBuffer.NormalKind);
    const indices = mesh.getIndices();
    const uvs = mesh.getVerticesData(Babylon.VertexBuffer.UVKind);
    const vertexCount = positions.length / 3;
    const vertexGrid = new Int32Array(vertexCount);
    for (let vi = 0; vi < vertexCount; vi++) {
      const lx = positions[vi * 3];
      const lz = positions[vi * 3 + 2];
      const ix = Math.round((lx + dims.width / 2) / KAIVURI_KENTTA_STEP_M);
      const iz = Math.round((lz + dims.height / 2) / KAIVURI_KENTTA_STEP_M);
      const gi = Math.max(0, Math.min(dims.nz - 1, iz)) * dims.nx + Math.max(0, Math.min(dims.nx - 1, ix));
      vertexGrid[vi] = gi;
      positions[vi * 3 + 1] = kaivuriKentta.heights[gi];
      // Laatoittamaton maatekstuuri: UVt 0..1 kentän yli
      // (u länsi->itä, v pohjoinen->etelä) — mukulakivi
      // jatkuu yhtenä ruudukkona eikä toistu 4 m välein.
      if (uvs) {
        uvs[vi * 2] = (lx + dims.width / 2) / dims.width;
        uvs[vi * 2 + 1] = (lz + dims.height / 2) / dims.height;
      }
    }
    // Yksi kangas koko kentälle (2048x1264, 8,9 px/m):
    // mukulakivi samalla 0,5 m kivikoolla kuin laatta, mutta
    // yhtenäisenä — koskematon pinta säilyttää ilmeensä.
    // Mip-kartat päällä (kenttä näkyy usein kokonaan kaukaa).
    const kenttaTex = new Babylon.DynamicTexture("kaivuri-kentta-tex",
      { width: KAIVURI_KENTTA_TEX.width, height: KAIVURI_KENTTA_TEX.height }, scene, true);
    drawKenttaTexture(kenttaTex.getContext(), {});
    kenttaTex.update();
    if (Babylon.Texture?.CLAMP_ADDRESSMODE !== undefined) {
      kenttaTex.wrapU = Babylon.Texture.CLAMP_ADDRESSMODE;
      kenttaTex.wrapV = Babylon.Texture.CLAMP_ADDRESSMODE;
    }
    const kenttaMaterial = new Babylon.StandardMaterial("kaivuri-kentta-mat", scene);
    kenttaMaterial.diffuseColor = new Babylon.Color3(1, 1, 1);
    kenttaMaterial.diffuseTexture = kenttaTex;
    kenttaMaterial.specularColor = new Babylon.Color3(0.02, 0.02, 0.02);
    mesh.material = kenttaMaterial;
    // Ei kärkivärejä: kaivetun maan väri on tekstuurissa
    // (multa), eikä kärkisävy saa tummentaa sitä toiseen
    // kertaan — kentän väri tulee yksin tekstuurista.
    kaivuriKentta.mesh = mesh;
    kaivuriKentta.positions = positions;
    kaivuriKentta.normals = normals;
    kaivuriKentta.indices = indices;
    kaivuriKentta.vertexGrid = vertexGrid;
    kaivuriKentta.texture = kenttaTex;
    kaivuriKentta.textureCtx = kenttaTex.getContext();
    if (uvs) mesh.updateVerticesData(Babylon.VertexBuffer.UVKind, uvs);
  }
  // Maatekstuurin maalaus likaiselle ruudukkoalueelle:
  // mukulakivi palautetaan ensin (tarkka uudelleenpiirto),
  // sitten multa kaivettujen kärkien kohdalle syvyyden
  // mukaan. Kutsutaan vain flushista, kun textureRect on.
  function repaintKaivuriKenttaTexture(rect) {
    const k = kaivuriKentta;
    const texW = KAIVURI_KENTTA_TEX.width, texH = KAIVURI_KENTTA_TEX.height;
    const step = KAIVURI_KENTTA_STEP_M;
    const pxPerM = texW / k.dims.width;
    // Pikselisuorakaide: ruudukkoalue + 1 solun marginaali
    // (mullan läiskät ulottuvat ~0,75 m kärjen yli).
    const x0w = KAIVURI_KENTTA_RECT.x0 + (rect.ix0 - 1) * step;
    const x1w = KAIVURI_KENTTA_RECT.x0 + (rect.ix1 + 1) * step;
    const z0w = KAIVURI_KENTTA_RECT.z0 + (rect.iz0 - 1) * step;
    const z1w = KAIVURI_KENTTA_RECT.z0 + (rect.iz1 + 1) * step;
    const [px0, pyTop] = kenttaTexturePx(x0w, z1w, texW, texH);
    const [px1, pyBottom] = kenttaTexturePx(x1w, z0w, texW, texH);
    redrawKenttaCobbleRect(k.textureCtx, {
      px0, py0: pyTop, px1, py1: pyBottom,
      width: texW, height: texH,
    });
    for (let iz = rect.iz0; iz <= rect.iz1; iz++) {
      for (let ix = rect.ix0; ix <= rect.ix1; ix++) {
        const gi = iz * k.dims.nx + ix;
        const f = kenttaSoilDepthF(k.heightsOriginal[gi], k.heights[gi]);
        if (!(f > 0.02)) continue;
        const wx = KAIVURI_KENTTA_RECT.x0 + ix * step;
        const wz = KAIVURI_KENTTA_RECT.z0 + iz * step;
        const [px, py] = kenttaTexturePx(wx, wz, texW, texH);
        paintKenttaSoil(k.textureCtx, {
          px, py, radiusPx: 0.75 * pxPerM, depthF: f, seed: gi + 1,
        });
      }
    }
  }
  function flushKaivuriKentta() {
    if (!kaivuriKentta) return;
    const k = kaivuriKentta;
    if (k.dirty) {
      for (let vi = 0; vi < k.vertexGrid.length; vi++) {
        const gi = k.vertexGrid[vi];
        k.positions[vi * 3 + 1] = k.heights[gi];
      }
      k.mesh.updateVerticesData(Babylon.VertexBuffer.PositionKind, k.positions);
      Babylon.VertexData.ComputeNormals(k.positions, k.indices, k.normals);
      k.mesh.updateVerticesData(Babylon.VertexBuffer.NormalKind, k.normals);
      k.mesh.refreshBoundingInfo();
      k.dirty = false;
    }
    // Tekstuuri: maalaus kankaalle heti (halpaa, vain likainen
    // alue), GPU-päivitys kuristettuna — flush ajetaan joka
    // freimi kaivun aikana, eikä 10 Mt tekstuuria saa ladata
    // joka freimi. Odotava päivitys valuu läpi seuraavilla
    // flush-kutsuilla (kaivun askel kutsuu flushia joka freimi).
    if (k.textureRect) {
      repaintKaivuriKenttaTexture(k.textureRect);
      k.textureRect = null;
      k.textureDirty = true;
    }
    if (k.textureDirty && Date.now() - k.lastTexUpload >= KAIVURI_KENTTA_TEX_UPLOAD_MS) {
      k.texture.update();
      k.textureDirty = false;
      k.lastTexUpload = Date.now();
    }
  }
  function alterKaivuriKentta(x, z, radiusX, delta, radiusZ = radiusX) {
    if (!kaivuriKentta) return false;
    const changed = alterKenttaHeights(kaivuriKentta.heights, kaivuriKentta.dims,
      KAIVURI_KENTTA_RECT, x, z, radiusX, delta, radiusZ);
    if (changed) {
      kaivuriKentta.dirty = true;
      const rect = kenttaDigRect(kaivuriKentta.dims, KAIVURI_KENTTA_RECT, x, z, radiusX, radiusZ);
      const prev = kaivuriKentta.textureRect;
      kaivuriKentta.textureRect = prev ? {
        ix0: Math.min(prev.ix0, rect.ix0), ix1: Math.max(prev.ix1, rect.ix1),
        iz0: Math.min(prev.iz0, rect.iz0), iz1: Math.max(prev.iz1, rect.iz1),
      } : rect;
    }
    return changed;
  }
  // Alkuperäiset normaalit + värit paikoilleen.
  kaivuriKentta.dirty = true;
  flushKaivuriKentta();

  // Kone: sama jaettu moduuli kuin Raksassa, pysäköity
  // aukion eteläosaan (-60, 28), keula pohjoiseen (yaw π).
  // Työmaatarvikkeet (multa/kivikasa/lava) EIVÄT tule peliin:
  // Kipatut maakasat (2027-01-02, Mika): kasat ovat koneen
  // ajettava pinta — kone nousee niiden päälle, ellei niitä
  // työnnetä puskulevyllä tai kauhalla pois. Kasa {x, z, rx, rz,
  // h, volume, mesh}; h on huippu maan (kenttä/portaat) yläpuolella.
  const kaivuriMounds = [];
  function kaivuriFieldYAt(x, z) {
    return kenttaHeightAt(kaivuriKentta.heights, kaivuriKentta.dims, KAIVURI_KENTTA_RECT, x, z);
  }
  // Koneen maan korkeus kohdassa: kenttä / portaat / kasat.
  function kaivuriGroundYAtPoint(x, z) {
    return kaivuriGroundYAt(kaivuriFieldYAt, kirkkoGroundY, kaivuriMounds, x, z);
  }
  // Kasan verkon muoto + paikka tilavuudesta (kippauksen pallo);
  // kasa on maan päällä, joten sen keskus seuraa maan korkeutta.
  function syncKaivuriMoundMesh(mound) {
    const shape = kaivuriMoundShape(mound.volume);
    mound.rx = shape.rx; mound.rz = shape.rz; mound.h = shape.h;
    mound.mesh.scaling.set(shape.rx * 2, shape.ry * 2, shape.rz * 2);
    const base = kaivuriGroundYAt(kaivuriFieldYAt, kirkkoGroundY, [], mound.x, mound.z) ?? KAIVURI_KENTTA_BASE_Y;
    mound.mesh.position.set(mound.x, base + 0.18, mound.z);
  }
  function removeKaivuriMound(mound) {
    const i = kaivuriMounds.indexOf(mound);
    if (i !== -1) kaivuriMounds.splice(i, 1);
    mound.mesh.dispose();
  }
  // Koneen maan seuranta: etu- ja takamoduulin kohdalta
  // (keskipiste ±2,65 m keulan suunnassa; pyörät moduuleissa
  // z ±1,62 m). Korkeus on akseleiden keskiarvo ja kallistus
  // niiden erotuksesta — kone nousee kasan/portaan päälle
  // etuakseli edellä ja vajoaa monttuun, kun monttu on
  // riittävän suuri. Kallistus rajataan ±0,30 rad.
  function updateKaivuriGroundFollow() {
    const yaw = kaivuri.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const cx = kaivuri.root.position.x, cz = kaivuri.root.position.z;
    const frontY = kaivuriGroundYAtPoint(cx + fx * 2.65, cz + fz * 2.65);
    const rearY = kaivuriGroundYAtPoint(cx - fx * 2.65, cz - fz * 2.65);
    if (frontY === null || frontY === undefined || rearY === null || rearY === undefined) return;
    kaivuri.root.position.y = (frontY + rearY) / 2;
    // Keula on paikallinen +z: etu korkeammalla -> nokka ylös
    // on negatiivinen rotation.x.
    const pitch = Math.max(-0.30, Math.min(0.30, -Math.atan2(frontY - rearY, 5.3)));
    kaivuri.root.rotation.x = pitch;
  }
  // Puskulevy (takana, leveys 3,4 m, paikallinen z n. -5,3 m)
  // työntää kasoja, kun levy on alhaalla (liuku ALHAALLA,
  // korkeus <= 0,7) ja kone liikkuu. Taaksepäin ajettaessa
  // kasa työnnetään mukana; eteenpäin ajettaessa levy
  // tasoittaa yli ajetun kasan paikallaan. Kasa poistuu,
  // kun sen tilavuus painuu alle kippausrajan.
  function pushKaivuriMoundsWithDozer(dx, dz, dt) {
    if (kaivuri.state.dozerHeight > 0.7) return;
    if (Math.hypot(dx, dz) < 0.001 || dt <= 0) return;
    const yaw = kaivuri.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const backward = dx * fx + dz * fz < 0;
    const cx = kaivuri.root.position.x, cz = kaivuri.root.position.z;
    for (const mound of [...kaivuriMounds]) {
      const ox = mound.x - cx, oz = mound.z - cz;
      const fwd = ox * fx + oz * fz;
      const right = -ox * fz + oz * fx;
      if (fwd < -6.2 || fwd > -4.4 || Math.abs(right) > 1.8) continue;
      if (backward) { mound.x += dx; mound.z += dz; }
      mound.volume *= Math.exp(-1.0 * dt);
      if (mound.volume <= KAIVURI_SOIL_DUMP_MIN_M3) removeKaivuriMound(mound);
      else syncKaivuriMoundMesh(mound);
    }
  }
  // ne ovat kiinteissä maailmakoordinaateissa (9,-3)/(9,3)/
  // (1,8) torin keskellä eivätkä seuraa konetta — hiekkalaatikko
  // käyttää samaa valintaa (includeWorksiteProps: false).
  const kaivuri = createVehicle8x8Test01(Babylon, scene, {
    position: { x: KAIVURI_PARK.x, z: KAIVURI_PARK.z },
    includeWorksiteProps: false,
  });
  kaivuri.root.rotation.y = KAIVURI_PARK.yaw;
  kaivuri.root.position.y = kaivuriGroundYAtPoint(KAIVURI_PARK.x, KAIVURI_PARK.z) ?? KAIVURI_KENTTA_BASE_Y;
  const kaivuriSoilMaterial = new Babylon.StandardMaterial("kaivuri-maa", scene);
  kaivuriSoilMaterial.diffuseColor = new Babylon.Color3(0.38, 0.29, 0.19);
  kaivuriSoilMaterial.specularColor = new Babylon.Color3(0.025, 0.025, 0.025);
  // Kuorma on asemakohtainen (hiekkalaatikko / Raksa: soilLoads
  // [station]); takakauha täyttyy omasta leikkauksestaan.
  const kaivuriSoilLoads = { front: 0, rear: 0 };
  const kaivuriSoilPayloads = { front: null, rear: null };
  const kaivuriSoilLastTip = { front: null, rear: null };
  const kaivuriSoilDigPass = { front: null, rear: null };
  // Aseman valinta Raksan data-station-mallilla (TAKAPÄÄ/
  // ETUPÄÄ). Määritellään tässä ylhäällä, sillä dump-napin
  // päivitys lukee sitä jo asetuksen aikana — myöhäinen `let`
  // kaataisi latauksen TDZ-virheeseen (sama vikaluokka kuin
  // earcut/VertexBuffer/Ray: testit eivät lataa sivua).
  let kaivuriStation = "front";
  const kaivuriRemoteControlsEl = document.querySelector("#kaivuriRemoteControls");
  const kaivuriGoToBtn = document.querySelector("#kaivuriGoToBtn");
  const kaivuriDumpBtn = document.querySelector("#kaivuriDumpBtn");
  const kaivuriDigBtn = document.querySelector("#kaivuriDigBtn");
  // Automaattikaivuu (Mika 2027-01-02 16:32): koneen ohjelma,
  // tilakone puhtaassa moduulissa (kaivuri-auto01.mjs).
  // Määritellään tässä ylhäällä, sillä joystickien ja nappien
  // käsittelijät kutsuvat pysäytystä jo asetuksen aikana —
  // myöhäinen `let` kaataisi latauksen TDZ-virheeseen (sama
  // vikaluokka kuin earcut/VertexBuffer/Ray).
  const kaivuriAuto = createKaivuriAuto();
  const kaivuriAutoMarkDigBtn = document.querySelector("#kaivuriAutoMarkDigBtn");
  const kaivuriAutoMarkDumpBtn = document.querySelector("#kaivuriAutoMarkDumpBtn");
  const kaivuriAutoStartBtn = document.querySelector("#kaivuriAutoStartBtn");
  let kaivuriDumpButtonState = "";
  // Kauko-ohjaus (Mika 2026-12-31 18:55: "Ei ohjaamossa,
  // vaan vieressä, se laite on kauko-ohjattava 30 metriä
  // riittää että taikuri saa ohjaimet"): taikuri ei mene
  // koneeseen lainkaan, vaan seisoo sen vieressä jalassa ja
  // ohjaa sitä 30 m säteellä. Etäisyys mitataan joka
  // kutsulla — updateWizardButtons 100 ms ajastimella
  // (ratikan tapaan) päivittää ohjainten näkyvyyden, ja
  // askeleen joka ruutu portittaa ajon + kaivun.
  let kaivuriDriveAxes = { x: 0, y: 0 };
  function kaivuriDistanceM() {
    return Math.hypot(wiz.x - kaivuri.root.position.x, wiz.z - kaivuri.root.position.z);
  }
  function kaivuriRemoteActive() {
    return kaivuriInRemoteRange(
      { x: kaivuri.root.position.x, z: kaivuri.root.position.z }, wiz, KAIVURI_REMOTE_RANGE_M);
  }
  function refreshKaivuriDumpButton() {
    if (!kaivuriDumpBtn) return;
    // Kippausnapin teksti seuraa VALITUN aseman kuormaa
    // (Raksa: soilLoads[selectedStation]).
    const amount = kaivuriSoilLoads[kaivuriStation];
    const label = amount > KAIVURI_SOIL_DUMP_MIN_M3
      ? "KIPPAÄ MAA (" + amount.toFixed(1).replace(".", ",") + ")"
      : "KIPPAÄ MAA";
    const state = label + "|" + (amount <= KAIVURI_SOIL_DUMP_MIN_M3);
    if (state === kaivuriDumpButtonState) return;
    kaivuriDumpButtonState = state;
    kaivuriDumpBtn.textContent = label;
    kaivuriDumpBtn.disabled = amount <= KAIVURI_SOIL_DUMP_MIN_M3;
    kaivuriDumpBtn.setAttribute("aria-label", amount > KAIVURI_SOIL_DUMP_MIN_M3
      ? "Kippaa maa kauhasta, kuormaa " + amount.toFixed(1).replace(".", ",")
      : "Kippaa maa kauhasta, kauha on tyhjä");
  }
  function updateKaivuriSoilPayload(station = kaivuriStation) {
    const tool = kaivuri.getWorkToolNode(station);
    if (!tool) return;
    let payload = kaivuriSoilPayloads[station];
    if (!payload || payload.parent !== tool) {
      if (payload) payload.dispose();
      payload = Babylon.MeshBuilder.CreateSphere("kaivuri-maa-kauhassa-" + station,
        { diameter: 0.72, segments: 10 }, scene);
      payload.parent = tool;
      payload.position.set(0, -0.34, 0.34);
      payload.material = kaivuriSoilMaterial;
      kaivuriSoilPayloads[station] = payload;
    }
    const amount = kaivuriSoilLoads[station];
    payload.setEnabled(amount > KAIVURI_SOIL_DUMP_MIN_M3);
    const capacity = station === "front" ? KAIVURI_SOIL_CAPACITY_FRONT_M3 : KAIVURI_SOIL_CAPACITY_REAR_M3;
    const fill = Math.max(0, Math.min(1, amount / capacity));
    payload.scaling.set(0.45 + fill * 2.35, 0.20 + fill * 0.95, 0.38 + fill * 1.35);
    payload.position.set(0, -0.43 + fill * 0.20, 0.34);
    refreshKaivuriDumpButton();
  }
  function depositKaivuriSoil(station = kaivuriStation) {
    const amount = kaivuriSoilLoads[station];
    if (amount <= KAIVURI_SOIL_DUMP_MIN_M3) return false;
    const tool = kaivuri.getWorkToolNode(station);
    if (!tool) return false;
    const forward = tool.getDirection(new Babylon.Vector3(0, 0, 1)).normalize();
    const down = tool.getDirection(new Babylon.Vector3(0, -1, 0)).normalize();
    const point = tool.getAbsolutePosition().add(forward.scale(0.62)).add(down.scale(0.24));
    // Pelisivulla ei ole lavoja — aina kasa kentälle. Kasa
    // rekisteröidään ajettavaksi pinnaksi: kone nousee sen
    // päälle (kaivuriGroundYAt), ellei sitä työnnetä pois.
    const mound = Babylon.MeshBuilder.CreateSphere("kaivuri-kipattu-maa",
      { diameter: 1, segments: 12 }, scene);
    mound.material = kaivuriSoilMaterial;
    const shape = kaivuriMoundShape(amount);
    kaivuriMounds.push({ x: point.x, z: point.z, rx: shape.rx, rz: shape.rz, h: shape.h, volume: amount, mesh: mound });
    syncKaivuriMoundMesh(kaivuriMounds[kaivuriMounds.length - 1]);
    kaivuriSoilLoads[station] = 0;
    kaivuriSoilDigPass[station] = null;
    updateKaivuriSoilPayload(station);
    return true;
  }
  // Kauha kauhoo kasan kuormaan: palauttaa kauhotun määrän (m³).
  // Kärjen kohdalla oleva kasa kauhotaan ensin — kenttää ei
  // kaiveta kasan alta.
  function scoopKaivuriMoundAt(x, z, radius, maxTake) {
    let best = null, bestD2 = Infinity;
    for (const m of kaivuriMounds) {
      const d2 = (x - m.x) * (x - m.x) + (z - m.z) * (z - m.z);
      if (d2 < bestD2) { bestD2 = d2; best = m; }
    }
    if (!best || Math.sqrt(bestD2) > radius + best.rx || maxTake <= 0) return 0;
    const take = Math.min(best.volume, maxTake);
    best.volume -= take;
    if (best.volume <= KAIVURI_SOIL_DUMP_MIN_M3) removeKaivuriMound(best);
    else syncKaivuriMoundMesh(best);
    return take;
  }
  // Palauttaa kaivetun määrän (m³) — 0 jos maa ei antanut
  // mitään (pohja loppu) tai kauha on täysi. Kenttäpolku
  // lisää kuormaa vain jos maa todella madaltui (ennen:
  // kuorma kasvoi vaikka alterKaivuriKentta ei muuttanut
  // mitään — ilmaista maata tyhjästä; leikkauspolku tarkistaa
  // paluuarvon jo ennestään).
  function kaivuriDigAtBucket(station = kaivuriStation) {
    // Kaiva-nappi kaivaa ANNETUN aseman kauhan kohdalla
    // (etukauha tai takakauha) ja täyttää sen aseman kuorman.
    // Oletus on valittu asema (Kaiva-nappi); automaatti
    // antaa aina "front" (vain etuasema, 2027-01-02).
    const tool = kaivuri.getWorkToolNode(station);
    if (!tool) return 0;
    const forward = tool.getDirection(new Babylon.Vector3(0, 0, 1)).normalize();
    const down = tool.getDirection(new Babylon.Vector3(0, -1, 0)).normalize();
    const tip = tool.getAbsolutePosition().add(forward.scale(0.58)).add(down.scale(0.34));
    // Kaivettu maa täyttää valitun aseman kauhan — sama kaava
    // kuin kauhan leikkaus (bite × leveys × 8,0; Raksan
    // kippauskorjaus). Takakauha on kapeampi (0,90 m).
    const biteWidth = station === "front"
      ? KAIVURI_SOIL_BITE_WIDTH_FRONT_M : KAIVURI_SOIL_BITE_WIDTH_REAR_M;
    const capacity = station === "front"
      ? KAIVURI_SOIL_CAPACITY_FRONT_M3 : KAIVURI_SOIL_CAPACITY_REAR_M3;
    const removedVolume = KAIVURI_DIG_BUTTON_DEPTH_M * biteWidth * 1.0;
    const bite = removedVolume * 8.0;
    const free = capacity - kaivuriSoilLoads[station];
    const scooped = scoopKaivuriMoundAt(tip.x, tip.z, KAIVURI_DIG_BUTTON_RADIUS_M, Math.min(bite, free));
    if (scooped > 0) {
      kaivuriSoilLoads[station] = Math.min(capacity,
        kaivuriSoilLoads[station] + scooped);
      updateKaivuriSoilPayload(station);
      return scooped;
    }
    const changed = alterKaivuriKentta(tip.x, tip.z, KAIVURI_DIG_BUTTON_RADIUS_M, -KAIVURI_DIG_BUTTON_DEPTH_M);
    flushKaivuriKentta();
    const dug = changed ? bite : 0;
    kaivuriSoilLoads[station] = Math.min(capacity,
      kaivuriSoilLoads[station] + dug);
    updateKaivuriSoilPayload(station);
    return dug;
  }
  // Etutyötikku (PUOMI/TELESKOOPPI) Raksasta sellaisenaan:
  // kosketusjoystick, nuppi seuraa sormea, onMove (x, y, dt)
  // joka ruudulla. Pystyakseli on KÄÄNNETTY hiekkalaatikkoon
  // nähden (moveLoader(y*dt)): ylös-veto nostaa puomin.
  function attachKaivuriJoystick(id, onMove, knobTravel = 34, onRelease = null, setSupportsOnDown = true) {
    const pad = document.querySelector("#" + id);
    if (!pad) return;
    const knob = pad.querySelector(".joystick-knob");
    let activePointer = null, axis = { x: 0, y: 0 }, frameId = null, lastFrame = 0;
    const update = (event) => {
      const rect = pad.getBoundingClientRect();
      const radius = Math.min(rect.width, rect.height) * 0.34;
      const x = Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / radius));
      const y = Math.max(-1, Math.min(1, (event.clientY - (rect.top + rect.height / 2)) / radius));
      axis = { x, y };
      if (knob) knob.style.transform = "translate(" + (x * knobTravel) + "px," + (y * knobTravel) + "px)";
    };
    const tick = (time) => {
      if (activePointer === null) return;
      const dt = lastFrame ? Math.min((time - lastFrame) / 1000, 0.05) : 0;
      lastFrame = time;
      if (dt > 0 && !kaivuri.state.toolSwitching) onMove(axis.x, axis.y, dt);
      frameId = requestAnimationFrame(tick);
    };
    pad.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (activePointer !== null) return;
      activePointer = event.pointerId;
      pad.setPointerCapture(activePointer);
      // Tukijalat alas kosketuksesta: true/etupää -> etu,
      // "rear" -> taka (kaivurin tikut vaativat takatuet),
      // false -> ei mitään (ajotikku).
      if (setSupportsOnDown === "rear") kaivuri.setRearSupports(true);
      else if (setSupportsOnDown) kaivuri.setFrontSupports(true);
      update(event);
      lastFrame = 0;
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(tick);
    });
    pad.addEventListener("pointermove", (event) => {
      event.stopPropagation();
      if (event.pointerId === activePointer) update(event);
    });
    const release = (event) => {
      event.stopPropagation();
      if (event.pointerId !== activePointer) return;
      activePointer = null;
      axis = { x: 0, y: 0 };
      lastFrame = 0;
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      if (knob) knob.style.transform = "translate(0,0)";
      onRelease?.();
    };
    pad.addEventListener("pointerup", release);
    pad.addEventListener("pointercancel", release);
    pad.addEventListener("lostpointercapture", release);
  }
  attachKaivuriJoystick("kaivuriWorkStick", (x, y, dt) => {
    // Manuaalinen syöte pysäyttää automaatin heti (Mika
    // 2027-01-02 16:32: automatiikka jatkuu kunnes käyttäjä
    // puuttuu väliin) — ennen kantamaporttia, sillä tikku on
    // näkyvissä myös kantaman ulkopuolella kun automaatti käy.
    kaivuriAutoStop(kaivuriAuto, "manual");
    // Työtikku toimii vain kauko-ohjauksen kantamalla —
    // tikku on piilossa kantaman ulkopuolella, mutta kiinni
    // oleva tikku + ulos kävely portitetaan silti tässä.
    if (!kaivuriRemoteActive()) return;
    kaivuri.moveLoader(y * dt);
    kaivuri.extendLoader(x * 1.15 * dt);
  }, 34);
  // Ajotikku (AJO/OHJAUS) kauko-ohjaukseen: oma joystickinsa,
  // sillä taikurin oma joysticki liikkuu taikuria jalassa.
  // Akselit luetaan askeleessa (kauko-ohjaus portittaa).
  attachKaivuriJoystick("kaivuriDriveStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    kaivuriDriveAxes = { x, y };
  }, 34, () => { kaivuriDriveAxes = { x: 0, y: 0 }; }, false);
  // Takapään 5 joystickia + liukusäädin Raksasta sellaisenaan
  // (Mika 2026-12-31 17:05: samat ohjaimet kuin torninosturin
  // hytissä, auton ratissa ja kaivurissa, kaikilla omansa).
  // HUOM: takapään akselit ovat hiekkalaatikon kartoituksella
  // (moveDiggerArm(-y...), moveDiggerBoom(-y...) jne.) — niitä
  // ei ole käännetty; hiekkalaatikko on referenssi ja suunta
  // varmistetaan selaintarkistuksessa erikseen (etupään
  // workStick käyttää käännettyä akselia — siihen ei kosketa).
  // Keskijoystick on tässä vain takapäässä (etupäässä ei ole
  // keskijoystickia — etupään ohjaimet pysyvät ennallaan).
  const kaivuriScissorModeButton = document.querySelector("#scissorModeButton");
  const kaivuriScissorModeLabel = document.querySelector("#scissorModeLabel");
  const kaivuriScissorStick = document.querySelector("#scissorStick");
  let kaivuriScissorMode = "lift";
  function refreshKaivuriScissorMode() {
    const tipping = kaivuriScissorMode === "tip";
    if (kaivuriScissorModeLabel) {
      kaivuriScissorModeLabel.textContent = tipping ? "KIPPI + LEVENNYS" : "NOSTO + PYÖRITYS";
    }
    if (kaivuriScissorModeButton) {
      kaivuriScissorModeButton.textContent = tipping ? "VAIHDA NOSTOON" : "VAIHDA KIPPIIN";
    }
    if (kaivuriScissorStick) {
      kaivuriScissorStick.setAttribute("aria-label", tipping
        ? "Saksilavan joystick: pystyliike kippi, vaakaliike levennys"
        : "Saksilavan joystick: pystyliike nosto, vaakaliike pyöritys");
    }
  }
  if (kaivuriScissorModeButton) {
    kaivuriScissorModeButton.addEventListener("click", () => {
      kaivuriScissorMode = kaivuriScissorMode === "lift" ? "tip" : "lift";
      refreshKaivuriScissorMode();
    });
  }
  attachKaivuriJoystick("scissorStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (!kaivuriRemoteActive()) return;
    if (kaivuriScissorMode === "lift") {
      kaivuri.rotatePlatform(x * 1.25 * dt);
      kaivuri.lift(-y * 1.6 * dt);
    } else {
      kaivuri.extendPlatform(x * 0.9 * dt);
      kaivuri.tiltPlatform(-y * 0.9 * dt);
    }
  }, 30, null, false);
  refreshKaivuriScissorMode();
  attachKaivuriJoystick("diggerLeftStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (!kaivuriRemoteActive()) return;
    kaivuri.rotateDigger(x * 1.5 * dt);
    kaivuri.moveDiggerArm(-y * 1.25 * dt);
  }, 34, null, "rear");
  attachKaivuriJoystick("diggerRightStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (!kaivuriRemoteActive()) return;
    kaivuri.moveDiggerBucket(x * 1.5 * dt);
    kaivuri.moveDiggerBoom(-y * 1.15 * dt);
  }, 34, null, "rear");
  attachKaivuriJoystick("diggerExtensionStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (!kaivuriRemoteActive()) return;
    kaivuri.extendDiggerBoom(x * 0.8 * dt);
    kaivuri.extendDiggerArm(-y * 0.8 * dt);
  }, 18, null, "rear");
  const kaivuriCenterModeButton = document.querySelector("#centerModeButton");
  function refreshKaivuriCenterMode() {
    const driving = kaivuri.state.centerMode === "drive";
    if (!kaivuriCenterModeButton) return;
    kaivuriCenterModeButton.textContent = driving ? "VAIHDA ROTOTILTTIIN" : "VAIHDA AJOON";
    kaivuriCenterModeButton.setAttribute("aria-label", driving
      ? "Vaihda keskimmäinen joystick rototiltin ohjaukseen"
      : "Vaihda keskimmäinen joystick ajamiseen");
  }
  attachKaivuriJoystick("diggerRototiltStick", (x, y, dt) => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (!kaivuriRemoteActive()) return;
    if (kaivuri.state.centerMode === "drive") {
      // Ajo hiekkalaatikon tapaan (driveControl(-y, x, dt),
      // kuten etuajotikku Raksassa — ei kuten pelisivun
      // etuajotikun akselit, jotka luetaan askeleessa).
      if (Math.abs(x) > 0.08 || Math.abs(y) > 0.08) kaivuri.setRearSupports(false);
      kaivuri.driveControl(-y, x, dt);
    } else {
      kaivuri.rotateDiggerRototilt(x * 1.5 * dt);
      kaivuri.tiltDiggerRototilt(y * 1.2 * dt);
    }
  }, 34, null, "rear");
  if (kaivuriCenterModeButton) {
    kaivuriCenterModeButton.addEventListener("click", () => {
      kaivuriAutoStop(kaivuriAuto, "manual");
      kaivuri.setCenterMode(kaivuri.state.centerMode === "drive" ? "rototilt" : "drive");
      refreshKaivuriCenterMode();
    });
  }
  refreshKaivuriCenterMode();
  const kaivuriDozerSlider = document.querySelector("#dozerHeightSlider");
  const kaivuriDozerValue = document.querySelector("#dozerHeightValue");
  function updateKaivuriDozerHeight() {
    if (!kaivuriDozerSlider) return;
    const normalized = Number(kaivuriDozerSlider.value) / 100;
    const height = 0.25 + normalized * 1.30;
    kaivuri.setDozerHeight(height);
    if (kaivuriDozerValue) {
      kaivuriDozerValue.textContent = normalized < 0.34 ? "ALHAALLA" : normalized > 0.72 ? "YLHÄÄLLÄ" : "KESKELLÄ";
    }
  }
  if (kaivuriDozerSlider) {
    kaivuriDozerSlider.addEventListener("input", updateKaivuriDozerHeight);
    kaivuriDozerSlider.addEventListener("pointerdown", (event) => event.stopPropagation());
    kaivuriDozerSlider.addEventListener("touchstart", (event) => event.stopPropagation(), { passive: true });
    updateKaivuriDozerHeight();
  }
  // Aseman valinta Raksan data-station-mallilla: takapää
  // näyttää 5 takajoystickia + tilanapit + liukusäätimen,
  // etupää 2 etujoystickia. Vain yhden aseman ohjaimet
  // näkyvät kerrallaan. Oletus ETUPÄÄ (nykyinen toiminta
  // säilyy); takapää valitaan TAKAPÄÄ-napista.
  const kaivuriStationButtons = [...document.querySelectorAll("[data-kaivuri-station]")];
  const kaivuriFrontControlsEl = document.querySelector("#kaivuriFrontControls");
  const kaivuriRearControlsEl = document.querySelector("#kaivuriRearControls");
  function selectKaivuriStation(station) {
    kaivuriStation = station;
    kaivuri.setDriveTarget(station);
    const rearSelected = station === "rear";
    for (const button of kaivuriStationButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.kaivuriStation === station));
    }
    if (kaivuriFrontControlsEl) kaivuriFrontControlsEl.hidden = rearSelected;
    if (kaivuriRearControlsEl) kaivuriRearControlsEl.hidden = !rearSelected;
    if (rearSelected) kaivuri.setCenterMode("rototilt");
    else kaivuri.setCenterMode("drive");
    refreshKaivuriCenterMode();
    refreshKaivuriDumpButton();
    return station;
  }
  for (const button of kaivuriStationButtons) {
    button.addEventListener("click", () => {
      kaivuriAutoStop(kaivuriAuto, "manual");
      selectKaivuriStation(button.dataset.kaivuriStation);
    });
  }
  selectKaivuriStation("front");
  if (kaivuriDumpBtn) {
    kaivuriDumpBtn.addEventListener("click", () => {
      kaivuriAutoStop(kaivuriAuto, "manual");
      if (kaivuriRemoteActive()) depositKaivuriSoil();
    });
    refreshKaivuriDumpButton();
  }
  if (kaivuriDigBtn) kaivuriDigBtn.addEventListener("click", () => {
    kaivuriAutoStop(kaivuriAuto, "manual");
    if (kaivuriRemoteActive()) kaivuriDigAtBucket();
  });
  // Automaattikaivuu (Mika 2027-01-02 16:32): käyttäjä merkitsee
  // kaivu- ja purkupaikan ajamalla koneen niihin, sitten
  // käynnistää — automatiikka toistaa kaiva → aja → kippaa,
  // kunnes käyttäjä puuttuu väliin. Merkintä vaatii kantaman
  // (kone ajettiin paikalle kauko-ohjauksella); käynnistys on
  // koneen ohjelma, eikä sitä portiteta kantamalla. Uusi
  // merkintä kesken ajon pysäyttää automaatin ensin.
  function refreshKaivuriAutoButtons() {
    if (kaivuriAutoMarkDigBtn) {
      kaivuriAutoMarkDigBtn.textContent = kaivuriAuto.digSpot
        ? `Kaivupaikka ✓ (${kaivuriAuto.digSpot.x.toFixed(0)}, ${kaivuriAuto.digSpot.z.toFixed(0)})`
        : "Merkitse kaivupaikka";
      kaivuriAutoMarkDigBtn.disabled = !kaivuriRemoteActive();
      kaivuriAutoMarkDigBtn.setAttribute("aria-label", kaivuriAuto.digSpot
        ? `Kaivupaikka merkitty kohdassa ${kaivuriAuto.digSpot.x.toFixed(0)}, ${kaivuriAuto.digSpot.z.toFixed(0)}`
        : "Merkitse kaivupaikka koneen nykyisestä sijainnista");
    }
    if (kaivuriAutoMarkDumpBtn) {
      kaivuriAutoMarkDumpBtn.textContent = kaivuriAuto.dumpSpot
        ? `Purkupaikka ✓ (${kaivuriAuto.dumpSpot.x.toFixed(0)}, ${kaivuriAuto.dumpSpot.z.toFixed(0)})`
        : "Merkitse purkupaikka";
      kaivuriAutoMarkDumpBtn.disabled = !kaivuriRemoteActive();
      kaivuriAutoMarkDumpBtn.setAttribute("aria-label", kaivuriAuto.dumpSpot
        ? `Purkupaikka merkitty kohdassa ${kaivuriAuto.dumpSpot.x.toFixed(0)}, ${kaivuriAuto.dumpSpot.z.toFixed(0)}`
        : "Merkitse purkupaikka koneen nykyisestä sijainnista");
    }
    if (kaivuriAutoStartBtn) {
      kaivuriAutoStartBtn.textContent = kaivuriAuto.running
        ? "Pysäytä automaatti" : "Käynnistä automaatti";
      kaivuriAutoStartBtn.setAttribute("aria-label", kaivuriAuto.running
        ? "Pysäytä automaattikaivuu" : "Käynnistä automaattikaivuu");
    }
  }
  if (kaivuriAutoMarkDigBtn) kaivuriAutoMarkDigBtn.addEventListener("click", () => {
    if (!kaivuriRemoteActive()) return;
    kaivuriAutoStop(kaivuriAuto, "manual");
    kaivuriAutoMarkDig(kaivuriAuto, kaivuri.root.position.x, kaivuri.root.position.z);
    refreshKaivuriAutoButtons();
  });
  if (kaivuriAutoMarkDumpBtn) kaivuriAutoMarkDumpBtn.addEventListener("click", () => {
    if (!kaivuriRemoteActive()) return;
    kaivuriAutoStop(kaivuriAuto, "manual");
    kaivuriAutoMarkDump(kaivuriAuto, kaivuri.root.position.x, kaivuri.root.position.z);
    refreshKaivuriAutoButtons();
  });
  if (kaivuriAutoStartBtn) kaivuriAutoStartBtn.addEventListener("click", () => {
    if (kaivuriAuto.running) {
      kaivuriAutoStop(kaivuriAuto, "manual");
    } else {
      // Käynnistys vaatii molemmat paikat; muuten notice
      // kertoo tilarivillä mikä puuttuu.
      kaivuriAutoStart(kaivuriAuto, kaivuri.root.position.x, kaivuri.root.position.z);
    }
    refreshKaivuriAutoButtons();
  });
  refreshKaivuriAutoButtons();
  // Koneen paikannin (Mika 2027-01-02 17:33): kone katosi
  // 3D-näkymästä kahdessa selaintarkistuksessa, joten kamera
  // siirretään koneen luo napista. Vain kameran siirto, ei
  // koneen ohjaus — ei kantamaporttia, toimii myös kantaman
  // ulkopuolella. Seuranta kytketään pois (käyttäjä palaa
  // siihen "Vapaa kamera" / "Seuraa enkeliä" -napilla);
  // oletustila ei muutu pysyvästi. Kohde PAIKALLEEN, kuten
  // seurannassa (suora target-sijoitus kutsuisi setteriä ja
  // laskisi säteen vanhasta paikasta). Käsittelijä ajetaan
  // vasta klikistä, joten myöhemmin määritelty `followWizard`
  // on silloin jo alustettu (ei TDZ-ongelmaa).
  function goToKaivuri() {
    const mx = kaivuri.root.position.x, my = kaivuri.root.position.y, mz = kaivuri.root.position.z;
    if (povMode) setPovMode(false);
    followWizard = false;
    if (freeCameraTest) {
      runtime.camera.position = new Babylon.Vector3(mx + 10, my + 8, mz + 10);
      runtime.camera.setTarget(new Babylon.Vector3(mx, my + 1, mz));
    } else {
      runtime.camera.target.x = mx;
      runtime.camera.target.y = my + 1;
      runtime.camera.target.z = mz;
      runtime.camera.radius = 14;
      runtime.camera.beta = 1.0;
    }
    updateWizardButtons();
  }
  if (kaivuriGoToBtn) kaivuriGoToBtn.addEventListener("click", () => goToKaivuri());
  // Automaatin askel joka ruudulla: ajaa konetta itse
  // (driveControl) ja seuraa maata akseleillaan — kuten
  // kauko-ohjauksen askel, mutta ilman kantamaporttia
  // (ohjelma jatkuu vaikka taikuri jäisi yli 30 m päähän).
  // Tukijalat alas ajon ajaksi, kuten manuaalisessa ajossa.
  function runKaivuriAuto(dt) {
    if (kaivuri.state.toolSwitching) return;
    const prevX = kaivuri.root.position.x, prevZ = kaivuri.root.position.z;
    kaivuriAutoStep(kaivuriAuto, {
      x: prevX,
      z: prevZ,
      heading: kaivuri.root.rotation.y,
      load: () => kaivuriSoilLoads.front,
      dig: () => kaivuriDigAtBucket("front"),
      dump: () => depositKaivuriSoil("front"),
      drive: (throttle, steering, stepDt) => {
        kaivuri.setFrontSupports(false);
        if (kaivuri.state.connected) kaivuri.setRearSupports(false);
        kaivuri.driveControl(throttle, steering, stepDt);
      },
    }, dt);
    pushKaivuriMoundsWithDozer(
      kaivuri.root.position.x - prevX, kaivuri.root.position.z - prevZ, dt);
    for (const mound of kaivuriMounds) syncKaivuriMoundMesh(mound);
    updateKaivuriGroundFollow();
  }
  // Etukauhan leikkaus joka ruudulla (hiekkalaatikko / Raksa):
  // kauhan kärki koskettaa kenttää -> maa madaltuu ja kuorma
  // kasvaa; kallistus yli 0,34 rad kippaa. Takakauhan leikkaus
  // samalla kaavalla (hiekkalaatikon takavakiot: 0,90 m leveä,
  // 0,68 m syvä, täyttö 0,82; kippaus diggerBucket + rototiltTilt
  // yli 0,30 rad) — kuorma on asemakohtainen.
  function kaivuriBucketCut(dt) {
    if (kaivuri.state.toolSwitching) return;
    kaivuriBucketCutStation("front", dt);
    kaivuriBucketCutStation("rear", dt);
  }
  function kaivuriBucketCutStation(station, dt) {
    const tool = kaivuri.getWorkToolNode(station);
    if (!tool) return;
    const type = kaivuri.getWorkToolInfo(station)?.tool;
    if (station === "front" && type !== "frontBucket") return;
    if (station === "rear" && type !== "rearBucket") return;
    updateKaivuriSoilPayload(station);
    const isFront = station === "front";
    const bucketDepth = isFront ? KAIVURI_SOIL_MAX_DEPTH_FRONT_M : KAIVURI_SOIL_MAX_DEPTH_REAR_M;
    const capacity = isFront ? KAIVURI_SOIL_CAPACITY_FRONT_M3 : KAIVURI_SOIL_CAPACITY_REAR_M3;
    const biteWidth = isFront ? KAIVURI_SOIL_BITE_WIDTH_FRONT_M : KAIVURI_SOIL_BITE_WIDTH_REAR_M;
    const biteRadiusX = isFront ? KAIVURI_SOIL_BITE_RADIUS_X_M : KAIVURI_SOIL_BITE_RADIUS_X_REAR_M;
    const biteRadiusZ = isFront ? KAIVURI_SOIL_BITE_RADIUS_Z_M : KAIVURI_SOIL_BITE_RADIUS_Z_REAR_M;
    const fillFactor = isFront ? 1.0 : KAIVURI_SOIL_BITE_FILL_REAR;
    const dumpThreshold = isFront ? KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD : KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD;
    const forward = tool.getDirection(new Babylon.Vector3(0, 0, 1)).normalize();
    const down = tool.getDirection(new Babylon.Vector3(0, -1, 0)).normalize();
    const tip = tool.getAbsolutePosition().add(forward.scale(0.58)).add(down.scale(0.34));
    const surface = kenttaHeightAt(kaivuriKentta.heights, kaivuriKentta.dims,
      KAIVURI_KENTTA_RECT, tip.x, tip.z);
    if (surface === null) return;
    const travel = kaivuriSoilLastTip[station]
      ? Math.min(0.24, Babylon.Vector3.Distance(tip, kaivuriSoilLastTip[station])) : 0;
    kaivuriSoilLastTip[station] = tip.clone();
    let pass = kaivuriSoilDigPass[station];
    if (pass && tip.y > pass.entryY + 0.38) {
      kaivuriSoilDigPass[station] = null;
      pass = null;
    }
    const touching = tip.y <= surface + 0.10 && tip.y >= surface - bucketDepth - 0.04;
    if (!pass && touching && kaivuriSoilLoads[station] < capacity) {
      pass = { entryY: surface, cutDepth: 0, maxDepth: bucketDepth };
      kaivuriSoilDigPass[station] = pass;
    }
    if (pass && travel > 0.002 && touching && kaivuriSoilLoads[station] < capacity) {
      const bite = Math.min(pass.maxDepth - pass.cutDepth, travel * 0.72, KAIVURI_SOIL_BITE_MAX_M);
      if (bite > 0.001 && alterKaivuriKentta(tip.x, tip.z,
        biteRadiusX, -bite, biteRadiusZ)) {
        const removedVolume = bite * biteWidth * fillFactor;
        pass.cutDepth += bite;
        kaivuriSoilLoads[station] = Math.min(capacity,
          kaivuriSoilLoads[station] + removedVolume * 8.0);
        updateKaivuriSoilPayload(station);
      }
    }
    // Kallistuskippaus: etukauha bucketAngle, takakauha
    // diggerBucket + rototiltTilt (hiekkalaatikko).
    const bucketDumpAngle = isFront
      ? Math.max(0, kaivuri.state.bucketAngle)
      : Math.max(0, kaivuri.state.diggerBucket) + Math.max(0, kaivuri.state.rototiltTilt);
    if (bucketDumpAngle > dumpThreshold
      && kaivuriSoilLoads[station] > KAIVURI_SOIL_DUMP_MIN_M3) {
      depositKaivuriSoil(station);
    }
    flushKaivuriKentta();
  }
  wizardRenderer = character === REAPER_ID ? reaperRenderer : (character === TAIKURI30_ID ? wizardRenderer30 : wizardRendererV1);
  if (wizardRendererV1) {
    wizardRendererV1.root.setEnabled(character === "taikuri" && !hideWizardsForGhostTest);
    wizardRendererV1.hatRoot.setEnabled(character === "taikuri" && !hideWizardsForGhostTest);
  }
  if (wizardRenderer30) {
    wizardRenderer30.root.setEnabled(character === TAIKURI30_ID && !hideWizardsForGhostTest);
    wizardRenderer30.hatRoot.setEnabled(character === TAIKURI30_ID && !hideWizardsForGhostTest);
    wizardRenderer30.rabbitRoot.setEnabled(false);
  }
  reaperRenderer.root.setEnabled(character === REAPER_ID && !hideWizardsForGhostTest);
  if (wizardRenderer) {
    // Enkeli aloittaa auton vierestä jalan; auto jää omaksi ajettavaksi ajoneuvoksi.
    const spawn = roadster.exitPosition();
    wiz.x = spawn.x; wiz.z = spawn.z; wiz.y = groundYAt(wiz.x, wiz.z);
    wizardRenderer.root.position = new Babylon.Vector3(wiz.x, wiz.y, wiz.z);
    wizardRenderer.root.rotation = new Babylon.Vector3(0, wiz.yaw, 0);
  }
  function saveProgress30() {
    if (character !== TAIKURI30_ID) return;
    saveTaikuri30(window.localStorage, { x: wiz.x, z: wiz.z, yaw: wiz.yaw, spells: spellsCast, emotes: emotesUsed });
    savePeli(window.localStorage, peli);
  }
  function saveProgressV1() {
    if (character !== "taikuri") return;
    saveTaikuri(window.localStorage, { x: wiz.x, z: wiz.z, yaw: wiz.yaw });
    savePeli(window.localStorage, peli);
  }
  function setCharacter30(id) {
    // Lähtevän hahmon paikka talteen ENNEN vaihtoa (2026-12-23,
    // kohta F): vaihdon jälkeen saveProgress30/saveProgressV1
    // palauttaa heti, koska hahmo on jo uusi — ilman tätä
    // lähtevän hahmon viimeiset askeleet katosivat.
    saveProgress30();
    saveProgressV1();
    const is30 = id === TAIKURI30_ID;
    const isReaper = id === REAPER_ID;
    character = isReaper ? REAPER_ID : (is30 ? TAIKURI30_ID : "taikuri");
    if (wizardRendererV1) {
      wizardRendererV1.root.setEnabled(!is30 && !isReaper && !povMode && !hideWizardsForGhostTest);
      wizardRendererV1.hatRoot.setEnabled(!is30 && !isReaper && !povMode && !hideWizardsForGhostTest);
    }
    if (wizardRenderer30) {
      wizardRenderer30.root.setEnabled(is30 && !povMode && !hideWizardsForGhostTest);
      wizardRenderer30.hatRoot.setEnabled(is30 && !povMode && !hideWizardsForGhostTest);
      wizardRenderer30.rabbitRoot.setEnabled(false);
    }
    reaperRenderer.root.setEnabled(isReaper && !povMode && !hideWizardsForGhostTest);
    wizardRenderer = isReaper ? reaperRenderer : (is30 ? wizardRenderer30 : wizardRendererV1);
    // Viimeksi pelattu talteen (korjauskierros 2): latauksen
    // jälkeen jatketaan samalla hahmolla, ei tallennetulla 3.0:lla.
    saveLastCharacter(window.localStorage, character);
    // Hyppy + toiminto nollataan vaihdossa (ei ilmaan jäämistä);
    // y napsahtaa maan pinnalle seuraavassa askeleessa (absoluuttinen
    // korkeus: torilla 0,06, portailla/terassilla maan korkeus).
    wiz.y = 0; wiz.vy = 0; wiz.airborne = false; wiz.action = null;
    updateWizardButtons();
    saveProgress30();
    saveProgressV1();
  }
  let followWizard = !hideWizardsForGhostTest && !freeCameraTest;
  // Kävely 2D-kartan kohteeseen (2026-12-23, 2D-navigointi):
  // pitkä painallus 2D-kartalla asettaa kohteen; askel ohjaa
  // taikurin sinne olemassa olevalla liikkeellä + seinistä
  // liukumisella (ei reititystä rakennusten ympäri — suora
  // linja + liuku). Perille < 0,5 m; peruuntuu joystick/
  // WASD-syötteestä, uudesta napautuksesta, ratikkaan
  // noususta, kiipeämisestä, ohjaamoon menosta ja
  // "Pysäkille"-napista. Toimii molemmilla hahmoilla.
  let walkTarget = null;
  // Kävely nosturille (2026-12-23 korjauskierros, kohta J):
  // yksivaiheinen tikkaiden luo (CRANE_WALK_TARGET) — nosturi
  // on torin lounaiskulmassa avoimella aukiolla, joten reititin
  // (setWalkTarget, A*) kiertää esteet; aiemmin kaksivaiheinen
  // kadun suun (65,69) kautta, kun nosturi oli kaakossa
  // korttelien takana eikä suora linja torilta kulkenut.
  // Jumissa seinää vasten (2026-12-23 korjauskierros, kohta A):
  // peräkkäiset kehykset, joissa kävely kohteeseen ei etene
  // lainkaan — taikuri työntää seinää ikuisesti, ellei kohdetta
  // tyhjennetä. 10 kehystä (~0,5 s) suodattaa yksittäiset
  // nollasiirrot (dt 0, loitsu/emote pysäyttää liikkeen).
  let walkBlockedFrames = 0;
  // Reitin välipisteet (korjauskierros 3, kohta a): reititin
  // laskee ne setWalkTargetissa; kävelyhaara ohjaa nykyiseen
  // välipisteeseen, ei suoraan kohteeseen.
  let walkWaypoints = null;
  let walkWaypointIndex = 0;
  function setWalkTarget(target) {
    walkTarget = target && Number.isFinite(target.x) && Number.isFinite(target.z)
      ? { x: target.x, z: target.z } : null;
    walkBlockedFrames = 0;
    walkWaypoints = null;
    walkWaypointIndex = 0;
    if (walkTarget) {
      // Korjauskierros 5, kohta 4: minikartan napautus voi osua
      // metrejä kristallista ohi (200 px / 330 m) — magneetti
      // (4 m) vetää kävelykohteen kristallin luo, jotta 2,5 m
      // keräyssäde laukeaa. Suuntima siirretään samaan pisteeseen,
      // jotta "0 m" tarkoittaa kristallia, ei napautuskohtaa.
      const snapped = karttapohjaSnapWalkTarget(walkTarget, peli?.crystals);
      // Korjauskierros 6, kohta 4: suuntima asetetaan AINA, ei
      // vain magneettihaarassa — (-45,27) ei ole kristallin
      // luona, joten vanha suuntima jäi voimaan.
      if (snapped !== walkTarget) {
        walkTarget = snapped;
      }
      try { mapWindow?.setBearingTarget?.(walkTarget); } catch { /* suuntima on vapaaehtoinen */ }
      // Reititys: suora viiva pysähtyi seinään (tasku 17,22) —
      // reititin kiertää seinät A*:lla. Jos reittiä ei ole
      // (kohde seinän sisällä), ei kävellä lainkaan.
      let route = null;
      try { route = wizardReitti?.route(wiz.x, wiz.z, walkTarget.x, walkTarget.z); } catch { route = null; }
      if (!route) {
        walkTarget = null;
        try { mapWindow?.setWalking?.(false); } catch { /* apuikkuna ei vielä valmis */ }
        try { mapWindow?.clearBearingTarget?.(); } catch { /* suuntima on vapaaehtoinen */ }
        return null;
      }
      walkWaypoints = route;
    }
    try { mapWindow?.setWalking?.(!!walkTarget); } catch { /* apuikkuna ei vielä valmis */ }
    return walkTarget;
  }
  // Taikurin silmistä (POV, 2026-12-18, Mika): sama ArcRotate-kamera
  // asetetaan silmien kohdalle katsomaan taikurin suuntaan. Kamera
  // on silmien paikalla (säde = kohteen etäisyys, kohde silmien
  // edessä), joten veto kääntää katsetta. Taikurin omat meshit
  // piilotetaan, etteivät pää/hattu peitä näkymää.
  const WIZARD_EYE_HEIGHT = 1.55; // silmien korkeus jalkojen yläpuolella
  const POV_TARGET_DISTANCE = 10; // kohde silmien edessä (myös säde)
  let povMode = false;
  let povLookYaw = 0; // katseen lisäys taikurin suuntaan (rad)
  let povLookPitch = 0; // katseen pystykulma (rad, ±1,2)
  let waveT = -1;
  // V1:n kumarrus (2026-12-23 korjauskierros, kohta C): D16V-mallissa
  // on "bow"-klippi (1,6 s), kuten "wave" — ajastin kuten waveT.
  // 3.0:n kumarrus kulkee tilakoneen kautta (bowReq30), V1:n tässä.
  let bowT = -1;
  // Hypyn (teleportti / nousu / poistuminen) jälkeen kameran kohde
  // napsaistaan suoraan taikurin luo — liuku vanhasta paikasta kadotti
  // hänet välillä näkyvistä (selaintarkistus 2026-12-18).
  let wizardSnapTarget = false;
  // Ratikan suunta edellisellä ruudulla: seuranta kääntää kameraa
  // ratikan mukana, jotta käytävän puoli pysyy käytävän puolella
  // myös kaarteissa (kiinteä alpha jäi seinän puolelle, kun ratikka
  // kääntyi — selaintarkistus 2026-12-18).
  let wizardLastHeading = null;
  // Nosturin kääntö (2026-12-19, Mika: "se nostin pitäisi saada
  // kääntymään"): yläosan kääntökulma (rad, 0 = puomi itään kuten
  // kirjastossa) + kääntönappuloiden pito-ohjaus (-1..1).
  // Käännetään vain ohjaamosta käsin (istuimelta).
  let craneSlew = 0;
  let craneSlewButtons = 0;
  // Koukun nosto/lasku ohjaamosta (2026-12-23, Mika: kurki taikurin
  // ohjaamaksi työkaluksi): plokin keskipisteen korkeus (m) +
  // koukunappuloiden pito-ohjaus (-1..1) + viimeisin syöte
  // (diag + ohjainsauvojen kallistus).
  let craneHookY = CRANE_HOOK.hookY0;
  let craneTrolleyOffsetM = CRANE_TROLLEY.initialOffsetM;
  let craneHookButtons = 0;
  let craneHookInput = 0;
  let craneSlewInput = 0;
  // Taikurin askeleen viimeisin virhe (2026-12-18): stepWizardin
  // catch nielaisi virheet hiljaa, joten kyydissä juuren jumiutuminen
  // nousupisteeseen ei näkynyt missään — istuva taikuri katosi
  // kuvasta, eikä syy selvinnyt. Virhe näytetään diagissa ja
  // konsolissa (vain kun viesti muuttuu, ettei se täytä lokia).
  let wizardStepError = null;
  let wizardStepErrorCount = 0;
  const wizardWalkControl = createWizardWalkControl({ response: karttapohjaJoystickResponse });
  const wizardJoy = {
    get x() { return wizardWalkControl.getState().x; },
    get y() { return wizardWalkControl.getState().y; },
    get active() { return wizardWalkControl.getState().pointerId !== null; },
  };
  // Joystickin vastekäyrä (korjauskierros 3, kohta l): raaka
  // veto on sormen paikka (nuppi näyttää sen), kulutuksessa
  // käytetään vastekäyrän läpi mennyttä arvoa — lyhyt veto
  // (~0,1–0,2) antoi 0,2–0,4 m/s eli 0 m käytännössä.
  let lastWalkDiagnostics = null;
  let lastWalkResolution = null;
  let wizardLastTick = Date.now();

  function groundYAt(x, z) {
    // Nosturin tasanne: sama (x, z) on sekä maata että tasannetta,
    // joten korkeus on tilaa — vain tasanteella seistessä (onPlatform)
    // palautetaan tasanteen pinta, muuten maa/laituri.
    if (wiz.onPlatform && isOnCranePlatform(x, z)) return CRANE_PLATFORM.y;
    // Karusellin lava / patsasjalusta / karusellin keskipylväs
    // (korjauskierros 3): pinnat kirjastodatasta, muuten taikuri
    // leikkaa lavan (0,4 m) ja jalustan (0,5 m) läpi. Järjestys
    // korkeimman mukaan (groundSurfaces on lajiteltu).
    for (const s of groundSurfaces) {
      if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.y;
    }
    for (const stop of LOOP_STOPS) {
      const p = stop.platform;
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p.y;
    }
    // Tuomiokirkon portaat + terassi (2026-12-23): portaiden
    // kohdalla askelman korkeus, terassin päällä 7,25 m — muuten
    // taikuri kävelisi portaiden läpi tasan 0-tasossa ja terassin
    // tukimuurin läpi mallintamattomaan kellariin.
    const kirkkoY = kirkkoGroundY(x, z);
    if (kirkkoY !== null) return kirkkoY;
    // Muokattava kenttä (Kaivuri): taikuri seuraa kaivettua
    // maata — kuopan pohjalle vajotaan, ei leijuta 0,06 m:ssä.
    return kenttaGroundYAt(x, z) ?? WIZARD_GROUND_Y;
  }
  // Lähin istuin ovea (doorX) lähimpänä, samalla sivulla (side ±1).
  function nearestSeat(tram, doorX, side) {
    let best = null, bestD = Infinity;
    for (const p of tram.vaunu.parts) {
      if (p.kind !== "seat" || !p.id.startsWith("istuin-")) continue;
      if (Math.sign(p.center[2]) !== side) continue;
      const d = Math.abs(p.center[0] - doorX);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  // Pysähtynyt ratikka, jonka oven lähellä taikuri seisoo (kävellessä).
  function boardableTram() {
    if (!wizardRenderer || wiz.mode !== "walk") return null;
    for (const tram of trams) {
      if (tram.run.phase !== "dwell") continue;
      const pose = tram.run.pose();
      for (const doorX of DOOR_X) {
        for (const side of [1, -1]) {
          const doorWorld = tramLocalToWorld(pose, [doorX, 0, side * 1.21]);
          if (Math.hypot(doorWorld[0] - wiz.x, doorWorld[2] - wiz.z) <= BOARD_DISTANCE_M) {
            return { tram, doorX, side, doorWorld };
          }
        }
      }
    }
    return null;
  }
  // Nosturin tikkaat (2026-12-18, Mika): taikuri on tikkaiden
  // juurella maassa tai tasanteella tikkaiden yläpäässä — silloin
  // näytetään "Kiipeä nosturiin" / "Kiipeä alas" -painike.
  // Tikkaat ovat maston pohjoissivulla (z 68,28); tasanne ulottuu
  // niiden alle (z 68,5), joten ylhäällä tikkaalta astutaan
  // suoraan tasanteelle.
  function climbableLadder() {
    if (!wizardRenderer || wiz.mode !== "walk") return false;
    return Math.hypot(CRANE_LADDER.x - wiz.x, CRANE_LADDER.z - wiz.z) <= CLIMB_START_DISTANCE_M;
  }
  function startClimb() {
    if (!climbableLadder()) return;
    setWalkTarget(null); // kävely kohteeseen peruuntuu kiipeämisestä
    wiz.mode = "climb";
    wiz.x = CRANE_LADDER.x;
    wiz.z = CRANE_LADDER.z;
    // Korkeus on tilaa: tasanteelta lähdettäessä y on 40,25 m,
    // maasta 0,06 m — groundYAt lukee vielä vanhan onPlatformin,
    // joten se on laskettava ennen kuin se nollataan.
    wiz.y = groundYAt(wiz.x, wiz.z);
    wiz.climbPhase = 0;
    wiz.yaw = 0; // kasvot mastoon päin (etelään)
    wiz.onPlatform = false;
    wizardSnapTarget = true;
    updateWizardButtons();
  }
  // Ohjaamo (2026-12-18, Mika: sisustus ja sisäänmeno): taikuri
  // on tasanteella oven edessä — silloin näytetään "Mene
  // ohjaamoon" -painike. Sisäänmeno napsauttaa hänet istuimelle
  // kasvot itään (puomille/kuormalle päin) ja kytkee taikurin
  // silmistä -näkymän päälle (ohjaamosta katsotaan istuimelta);
  // ulosmeno palauttaa tasanteelle oven eteen, kasvot pohjoiseen.
  function cabEnterable() {
    if (!wizardRenderer || wiz.mode !== "walk" || !wiz.onPlatform) return false;
    // Ovi kiertää ohjaamon mukana — sisään vain, kun ovi on
    // tasanteen äärellä (käännön jälkeen ovi voi olla toisella
    // puolella, jolloin tasanteelta ei ylety siihen).
    return isCabDoorNear(wiz.x, wiz.z, craneDoorAt(craneSlew));
  }
  function enterCab() {
    if (!cabEnterable()) return;
    setWalkTarget(null); // kävely kohteeseen peruuntuu ohjaamoon menosta
    // Älä teleporttaa istuimelle: näytetään lyhyt askellus ovesta
    // ohjaamon istuimelle. Hahmomalli käyttää tämän ajan kiipeämis-
    // asentoa ja siirtyy vasta animaation lopussa ohjaustilaan.
    wiz.mode = "cab-enter";
    wiz.inCab = false;
    wiz.cabEntryT = 0;
    wiz.cabEntryFrom = {
      x: wiz.x, y: wiz.y ?? CRANE_CAB.floorY, z: wiz.z, yaw: wiz.yaw,
    };
    wiz.onPlatform = false;
    wiz.moving = true;
    wiz.climbPhase = 0;
    wizardSnapTarget = true;
    // Pidä hahmo näkyvissä: ohjaamon käyttöasento ja kädet sauvoilla
    // ovat osa pelimaailman kolmannen persoonan animaatiota.
    setPovMode(false);
    updateWizardButtons();
  }
  function exitCab() {
    if (wiz.mode !== "cab") return;
    // Ulos vain, kun ohjaamo on käännetty takaisin (ovi
    // tasanteelle päin) — muuten taikuri astuisi tyhjyyteen
    // oven ollessa toisella puolella (tasanne on vain pohjoisessa).
    // Käännä ensin takaisin kääntönappuloilla / A-D:llä.
    if (!isCraneAligned(craneSlew)) return;
    wiz.mode = "walk";
    wiz.inCab = false;
    wiz.x = CRANE_CAB.exitX;
    wiz.z = CRANE_CAB.exitZ;
    wiz.yaw = CRANE_CAB.exitYaw;
    wiz.onPlatform = true;
    if (povMode) setPovMode(false);
    wizardSnapTarget = true;
    updateWizardButtons();
  }
  // Kamera käytävälle päin (edestä-sivulta): istuva taikuri näkyy,
  // ei seinän läpi. Babylon ArcRotateCamera: offset =
  // r·(cos α·sin β, cos β, sin α·sin β), joten α = atan2(dz, dx),
  // β = acos(dy). Suunta = käytävä + hieman keulaan + hieman ylös.
  function aimRideCamera(tram) {
    const pose = tram.run.pose();
    const origin = tramLocalToWorld(pose, [0, 0, 0]);
    const aisle = tramLocalToWorld(pose, [0, 0, -Math.sign(wiz.seat.z)]);
    const bow = tramLocalToWorld(pose, [1, 0, 0]);
    const dir = [
      (aisle[0] - origin[0]) + (bow[0] - origin[0]) * 0.6,
      0.35,
      (aisle[2] - origin[2]) + (bow[2] - origin[2]) * 0.6,
    ];
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    runtime.camera.alpha = Math.atan2(dir[2] / dl, dir[0] / dl);
    runtime.camera.beta = Math.acos(dir[1] / dl);
    wizardLastHeading = pose.headingRad;
  }
  function boardTram(spot) {
    const seat = nearestSeat(spot.tram, spot.doorX, spot.side);
    if (!seat) return;
    setWalkTarget(null); // kävely kohteeseen peruuntuu ratikkaan noususta
    wiz.mode = "ride";
    wiz.onPlatform = false;
    wiz.tramKey = spot.tram.key;
    wiz.seat = { x: seat.center[0], z: seat.center[2] };
    runtime.camera.radius = WIZARD_FOLLOW_RADIUS_RIDE;
    aimRideCamera(spot.tram);
    wizardSnapTarget = true;
    updateWizardButtons();
  }
  function alightTram() {
    const tram = trams.find((t) => t.key === wiz.tramKey);
    if (!tram) return;
    const pose = tram.run.pose();
    // Oven kohdalta ulos laiturille (3 m vaunun sivusta, samalta puolelta).
    const out = tramLocalToWorld(pose, [wiz.seat.x, 0, Math.sign(wiz.seat.z) * 3.0]);
    wiz.x = out[0];
    wiz.z = out[2];
    wiz.mode = "walk";
    wiz.tramKey = null;
    wiz.seat = null;
    wizardLastHeading = null;
    runtime.camera.radius = WIZARD_FOLLOW_RADIUS_WALK;
    wizardSnapTarget = true;
    updateWizardButtons();
  }
  function goToNearestStop() {
    // "Pysäkille" siirtää taikurin suoraan — kävely kohteeseen
    // peruuntuu, ettei vanha kohde jää voimaan siirron jälkeen.
    setWalkTarget(null);
    // Korjauskierros 6, kohta 3/5: suuntima tyhjenee myös
    // teleportissa — muuten vanha suuntima jää voimaan ja
    // näyttää siltä kuin nappi "vain asettaisi suuntiman".
    try { mapWindow?.clearBearingTarget?.(); } catch { /* suuntima on vapaaehtoinen */ }
    // Toimii myös ratikassa: ensin pois kyydistä, sitten lähimmälle
    // pysäkille — muuten "Pysäkille" ei tehnyt mitään kyydissä ja
    // kamera jäi osoittamaan rakennuksia (selaintarkistus 2026-12-18).
    // Sama ohjaamossa: ensin ulos ohjaamosta, sitten pysäkille.
    if (wiz.mode === "cab") {
      wiz.mode = "walk";
      wiz.inCab = false;
      wiz.onPlatform = false;
      if (povMode) setPovMode(false);
    }
    if (wiz.mode === "ride") {
      wiz.mode = "walk";
      wiz.tramKey = null;
      wiz.seat = null;
      wizardLastHeading = null;
    }
    wiz.onPlatform = false;
    let best = null, bestD = Infinity;
    for (const stop of LOOP_STOPS) {
      const p = stop.platform;
      const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
      const d = Math.hypot(cx - wiz.x, cz - wiz.z);
      if (d < bestD) { bestD = d; best = { cx, cz }; }
    }
    if (!best) return;
    wiz.x = best.cx;
    wiz.z = best.cz;
    wizardSnapTarget = true;
    if (followWizard) runtime.camera.radius = WIZARD_FOLLOW_RADIUS_WALK;
  }
  // Automaattikaivuu tilariville: vaihe käynnissä, syy
  // pysäytettynä, puuttuva paikka käynnistyksen estyessä.
  function kaivuriAutoStatusText() {
    if (kaivuriAuto.running) {
      const phase = {
        dig: "kaivaa",
        driveToDump: "ajaa purkupaikalle",
        dump: "kippaa",
        driveToDig: "ajaa kaivupaikalle",
      }[kaivuriAuto.phase];
      return phase ? ` · Automaatti: ${phase}` : "";
    }
    if (kaivuriAuto.phase === "stopped" && kaivuriAuto.stopReason) {
      const reason = {
        manual: "käyttäjä puuttui väliin",
        stuck: "kone jumissa",
        "no-dig": "kaivu ei tuottanut maata",
        "dump-failed": "kippaus epäonnistui",
        "no-target": "kohde puuttuu",
      }[kaivuriAuto.stopReason] ?? kaivuriAuto.stopReason;
      return ` · Automaatti: pysäytetty (${reason})`;
    }
    if (kaivuriAuto.notice) {
      const missing = kaivuriAuto.notice === "dig+dump"
        ? "merkitse ensin kaivu- ja purkupaikka"
        : kaivuriAuto.notice === "dig"
          ? "merkitse ensin kaivupaikka"
          : "merkitse ensin purkupaikka";
      return ` · Automaatti: ${missing}`;
    }
    return "";
  }
  function wizardStatusText() {
    if (!wizardRenderer) return " · enkeli ei latautunut";
    const at = wiz.mode === "ride"
      ? ` · ratikassa ${wiz.tramKey === "A" ? "2A" : "2B"}`
      : wiz.mode === "climb"
        ? ` · tikkailla (${wiz.y.toFixed(1)} m)`
        : wiz.mode === "cab-enter"
        ? " · nousee nosturin ohjaamoon"
        : wiz.mode === "cab"
          ? ` · ohjaamossa (40 m, koukku ${craneHookY.toFixed(1)} m)`
          : wiz.onPlatform
            ? " · nosturin tasanteella (40 m)"
            : wiz.mode === "fly"
              ? ` · enkeli lentää (${wiz.y.toFixed(1)} m)`
              : ` · enkeli (${wiz.x.toFixed(0)}, ${wiz.z.toFixed(0)})`;
    const kaivuriPos = ` · kone (${kaivuri.root.position.x.toFixed(0)}, ${kaivuri.root.position.z.toFixed(0)})`;
    const board = boardableTram();
    const climb = climbableLadder();
    const cab = cabEnterable();
    const kaivuriRemote = kaivuriRemoteActive();
    const kaivuriDist = kaivuriDistanceM();
    const slewBack = wiz.mode === "cab" && !isCraneAligned(craneSlew);
    const cameraLabel = freeCameraTest
      ? ` · vapaa kamera (korkeus ${runtime.camera.position.y.toFixed(1)} m)`
      : ` · säde ${runtime.camera.radius.toFixed(1)} m`;
    return `${at}${kaivuriPos}${board ? " · nouse ratikkaan!" : ""}${climb ? " · kiipeä nosturiin!" : ""}${cab ? " · mene ohjaamoon!" : ""}${kaivuriRemote ? " · kaivuri kauko-ohjauksessa" + (kaivuriStation === "rear" ? " (TAKAPÄÄ)" : " (ETUPÄÄ)") : (kaivuriDist <= KAIVURI_REMOTE_RANGE_M * 2 ? " · kaivuri: mene lähemmäs (kauko-ohjaus 30 m)" : "")}${kaivuriAutoStatusText()}${slewBack ? " · käännä ohjaamo takaisin ennen poistumista!" : ""}${waveT >= 0 ? " · heiluttaa" : ""}${(character === TAIKURI30_ID || character === REAPER_ID) ? `${wiz.action ? ` · ${wiz.action.kind === "hoodRat" ? "huppu ja rotta" : (wiz.action.kind === "scythe" ? "viikate" : wiz.action.kind)}` : ""}${wiz.airborne && wiz.mode !== "fly" ? " · hyppy" : ""}` : ""}${cameraLabel} · z ${wiz.z.toFixed(0)}`;
  }
  function updateWizardButtons() {
    const controls = document.querySelector("#controls");
    if (controls) {
      if (wiz.mode === "drive") controls.dataset.driving = "true";
      else delete controls.dataset.driving;
    }
    if (vehicleActionBtn) {
      const canEnter = roadsterCanEnter(roadsterState, wiz);
      const show = wiz.mode === "drive" || canEnter;
      vehicleActionBtn.style.display = show ? "" : "none";
      vehicleActionBtn.textContent = wiz.mode === "drive"
        ? (vehicleExitRequested ? "Jarrutetaan…" : (Math.abs(roadsterState.speed) > 0.25 ? "Pysähdy ja poistu" : "Poistu autosta"))
        : "Nouse autoon";
      vehicleActionBtn.setAttribute("aria-label", vehicleActionBtn.textContent);
    }
    // Kaivuri — kauko-ohjaus (Mika 2026-12-31 18:55): koneen
    // ohjaimet (ajotikku, työtikku, Kaiva, KIPPAÄ MAA) näkyvät
    // vain 30 m säteellä koneesta; taikuri kävelee jalassa,
    // joten valikkoa ei piiloteta eikä kameraa käännetä.
    // Päivitetään 100 ms ajastimella (ratikan tapaan).
    // Automaatti käynnissä pitää ohjaimet näkyvissä myös
    // kantaman ulkopuolella (2027-01-02): käyttäjän on
    // päästävä "Pysäytä automaatti" -nappiin milloin vain.
    // Manuaaliset ohjaimet portitetaan yhä kantamalla
    // käsittelijöissään.
    // Paikannin (Mika 2027-01-02 17:33): "Koneen luo" -rivi
    // on paneelissa mutta piilotettavan sisäosan ulkopuolella,
    // joten se pysyy näkyvissä myös kantaman ulkopuolella —
    // vain sisäosa (#kaivuriRemoteControls) piilotetaan.
    if (kaivuriRemoteControlsEl) {
      kaivuriRemoteControlsEl.style.display = kaivuriRemoteActive() || kaivuriAuto.running ? "" : "none";
    }
    refreshKaivuriAutoButtons();
    const boardBtn = document.querySelector("#wizardBoardBtn");
    const alightBtn = document.querySelector("#wizardAlightBtn");
    const climbBtn = document.querySelector("#wizardClimbBtn");
    const cabBtn = document.querySelector("#wizardCabBtn");
    const followBtn = document.querySelector("#wizardFollowBtn");
    const povBtn = document.querySelector("#wizardPovBtn");
    const flightBtn = document.querySelector("#angelFlightBtn");
    const riseBtn = document.querySelector("#angelRiseBtn");
    const descendBtn = document.querySelector("#angelDescendBtn");
    const inAngelMode = wiz.mode === "walk" || wiz.mode === "fly";
    if (flightBtn) {
      flightBtn.style.display = inAngelMode ? "" : "none";
      flightBtn.textContent = wiz.mode === "fly" ? "🪽 Laskeudu" : "🪽 Lähde lentoon";
    }
    if (riseBtn) riseBtn.style.display = wiz.mode === "fly" ? "" : "none";
    if (descendBtn) descendBtn.style.display = wiz.mode === "fly" ? "" : "none";
    const board = boardableTram();
    if (boardBtn) {
      const show = !!board;
      boardBtn.style.display = show ? "" : "none";
      if (show) boardBtn.textContent = `🚋 Nouse ratikkaan ${board.tram.tramId}`;
    }
    if (climbBtn) {
      const show = climbableLadder();
      climbBtn.style.display = show ? "" : "none";
      if (show) climbBtn.textContent = wiz.onPlatform ? "🪜 Kiipeä alas" : "🪜 Kiipeä nosturiin";
    }
    // Kävele nosturille (2026-12-23, kohta J): tikkaat ovat
    // torin lounaiskulmassa, eikä pitkä painallus voi kohdistaa
    // niihin tarkasti — nappi vie taikurin tikkaiden luo
    // (CRANE_WALK_TARGET, reititin kiertää esteet). Korjauskierros 5:
    // nappi on AINA listalla, mistä vain — nosturille kävely on
    // aina mahdollista (ratikasta/ohjaamosta/tikkailta palataan
    // ensin kävelytilaan napin käsittelijässä). Tikkaiden luona
    // näkyy "Kiipeä nosturiin" tämän rinnalla.
    const walkToCraneBtn = document.querySelector("#wizardWalkToCraneBtn");
    if (walkToCraneBtn) {
      walkToCraneBtn.style.display = "";
    }
    if (cabBtn) {
      const show = cabEnterable() || wiz.mode === "cab";
      cabBtn.style.display = show ? "" : "none";
      if (show) cabBtn.textContent = wiz.mode === "cab" ? "🚪 Poistu ohjaamosta" : "🪑 Mene ohjaamoon";
    }
    // Nosturin kääntö vain ohjaamossa (istuimelta ohjataan).
    const slewLeftBtn = document.querySelector("#wizardSlewLeftBtn");
    const slewRightBtn = document.querySelector("#wizardSlewRightBtn");
    if (slewLeftBtn) slewLeftBtn.style.display = wiz.mode === "cab" ? "" : "none";
    if (slewRightBtn) slewRightBtn.style.display = wiz.mode === "cab" ? "" : "none";
    // Koukun nosto/lasku vain ohjaamossa (samat pito-napit).
    const hookUpBtn = document.querySelector("#wizardHookUpBtn");
    const hookDownBtn = document.querySelector("#wizardHookDownBtn");
    if (hookUpBtn) hookUpBtn.style.display = wiz.mode === "cab" ? "" : "none";
    if (hookDownBtn) hookDownBtn.style.display = wiz.mode === "cab" ? "" : "none";
    const trolleyControl = document.querySelector("#craneTrolleyControl");
    if (trolleyControl) trolleyControl.style.display = wiz.mode === "cab" ? "flex" : "none";
    if (alightBtn) {
      const tram = wiz.mode === "ride" ? trams.find((t) => t.key === wiz.tramKey) : null;
      alightBtn.style.display = tram && tram.run.phase === "dwell" ? "" : "none";
    }
    if (followBtn) {
      followBtn.textContent = followWizard ? "🎥 Seuraa enkeliä ✓" : "🗺️ Vapaa kamera";
      if (freeCameraTest) followBtn.style.display = "none";
    }
    if (povBtn) {
      povBtn.textContent = povMode ? "🎥 Seurantakamera" : "👁️ Enkelin silmistä";
      if (freeCameraTest) povBtn.style.display = "none";
    }
    // Hahmon valinta + toiminnot (vain walk-tilassa): Hyppy ja
    // Kumarrus ovat MOLEMMILLA hahmoilla (2026-12-23 korjauskierros,
    // kohta C — V1:n valikosta puuttuivat, vaikka D16V-mallissa on
    // bow-klippi ja hypyn fysiikka on sama kuin 3.0:lla). Loitsu,
    // Voitontanssi ja Ripaska ovat 3.0:n omia (kristallisauva +
    // 3.0:n tanssiklipit; V1:llä ei ole niitä), Heilautus V1:n.
    const is30 = character === TAIKURI30_ID;
    const isReaper = character === REAPER_ID;
    const show30 = (id, visible) => { const b = document.querySelector(id); if (b) b.style.display = visible ? "" : "none"; };
    const inWalk = wiz.mode === "walk";
    show30("#wizardJumpBtn", inWalk && !isReaper);
    show30("#wizardSpellBtn", is30 && inWalk);
    // Kehityskierros 1: loitsun jäähdytys näkyy napissa
    // (3.0:n jäädytys, 10 s) — pelaaja näkee milloin loitsu
    // on taas käytettävissä. updateWizardButtons ajetaan
    // 100 ms välein (tramTimer), joten luku päivittyy.
    const spellBtn = document.querySelector("#wizardSpellBtn");
    if (spellBtn && isReaper && inWalk) spellBtn.textContent = "⚔️ Viikatteen heilautus";
    else if (spellBtn && is30 && inWalk) {
      const freeze = peliFreezeStatus(peli);
      spellBtn.textContent = freeze.ready ? "✨ Loitsu" : `✨ Loitsu (${freeze.readyIn} s)`;
    }
    show30("#wizardBowBtn", inWalk && !isReaper);
    show30("#wizardVictoryBtn", is30 && inWalk);
    show30("#wizardRipaskaBtn", is30 && inWalk);
    const hoodRatBtn = document.querySelector("#wizardBowBtn");
    if (hoodRatBtn) hoodRatBtn.textContent = isReaper ? "🐀 Huppu ja rotta" : "🙇 Kumarrus";
    if (vehicleActionBtn) vehicleActionBtn.addEventListener("click", toggleRoadster);
  const angelFlightBtn = document.querySelector("#angelFlightBtn");
  if (angelFlightBtn) angelFlightBtn.addEventListener("click", toggleAngelFlight);
  const angelRiseBtn = document.querySelector("#angelRiseBtn");
  const angelDescendBtn = document.querySelector("#angelDescendBtn");
  if (angelRiseBtn) angelRiseBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); flightVerticalInput = 1; });
  if (angelDescendBtn) angelDescendBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); flightVerticalInput = -1; });
  const clearFlightVertical = () => { flightVerticalInput = 0; };
  window.addEventListener("pointerup", clearFlightVertical);
  window.addEventListener("pointercancel", clearFlightVertical);
  const waveBtn = document.querySelector("#wizardWaveBtn");
    if (waveBtn) waveBtn.style.display = (is30 || isReaper) ? "none" : "";
    const reaperBtn = document.querySelector("#charReaperBtn"), v30 = document.querySelector("#char30Btn");
    if (reaperBtn) reaperBtn.style.opacity = isReaper ? 1 : 0.55;
    if (v30) v30.style.opacity = is30 ? 1 : 0.55;
    // Ohjainlaatikot (2026-12-23, vaihe 2b): näkyvyys napin
    // display-tiloista — samat ehdot kuin yllä, ei uutta logiikkaa.
    updateControlBoxes();
  }
  // Seikka-peli (2026-12-23): kristallien + ihmisten 3D-meshien
  // synkronointi pelitilasta joka askeleella. Kristalli näkyy
  // vain kentällä ("field") — kannettu/palautettu piilotetaan;
  // pyöriminen + syke tekevät sen löydettäväksi. Koskemattomuus:
  // taikuri välkkyy 8 Hz (juuri + hattu piiloon vuorotellen).
  function syncPeliMeshes(nowSec, dt = 1 / 60) {
    // Kehityskierros 1: yötasolla (3, 6, 9, 12) kristallit
    // hehkuvat kirkkaammin, ihmiset himmeämmin.
    const night = peliIsNightLevel(peli.level);
    // Palautusmajakan leijuva oktaedri (korjauskierros 3, kohta c).
    if (peliBeaconGem) {
      peliBeaconGem.rotation.y = nowSec * 0.8;
      peliBeaconGem.position.y = 10.5 + 0.3 * Math.sin(nowSec * 1.2);
    }
    for (const { mesh, def } of peliCrystalMeshes) {
      const c = peli.crystals.find((k) => k.id === def.id);
      const visible = !!c && c.state === "field";
      mesh.setEnabled(visible);
      if (!visible) continue;
      mesh.material.emissiveColor = peliHexColor(def.color).scale(night ? 1.4 : 0.9);
      const pulse = 1 + 0.15 * Math.sin(nowSec * 2 + def.x);
      mesh.scaling.set(pulse, pulse, pulse);
      mesh.rotation.y = nowSec * 0.8;
      mesh.position.y = def.y + 1.2 + 0.15 * Math.sin(nowSec * 1.5 + def.z);
    }
    peli.people.forEach((p, i) => {
      const m = peliPeopleMeshes[i];
      if (!m) return;
      const y = p.y ?? 0.06;
      const bob = Math.abs(Math.sin(nowSec * 6 + i * 1.7)) * 0.03;
      m.body.position.set(p.x, y + 0.75 + bob, p.z);
      m.head.position.set(p.x, y + 1.5 + bob, p.z);
      m.body.rotation.y = p.yaw || 0;
      // Kehityskierros 1: jäässä oleva ihminen näkyy sinisenä
      // (jäätyneenä) — sama väri kuin 2D-kartan merkillä;
      // yötasolla ihmiset himmeämmin (tummempi väri).
      const frozen = (p.frozenUntil || 0) > (peli.time || 0);
      if (frozen) {
        m.body.material.diffuseColor = new Babylon.Color3(0.45, 0.75, 1);
        m.body.material.emissiveColor = new Babylon.Color3(0.15, 0.3, 0.5);
      } else {
        const dim = night ? 0.45 : 1;
        const base = peliHexColor(PELI_IHMINEN_VARIT[i]);
        m.body.material.diffuseColor = new Babylon.Color3(base.r * dim, base.g * dim, base.b * dim);
        m.body.material.emissiveColor = new Babylon.Color3(0, 0, 0);
      }
      // Jäädytysvisualisointi (korjauskierros 3, kohta i):
      // valkoinen jäärengas jaloissa + valkoinen timantti pään
      // yllä — sininen vartalo ei erotu sinisten ihmisten
      // joukossa. Näkyvät vain jäädytyksen ajan.
      if (m.iceRing) {
        m.iceRing.setEnabled(frozen);
        m.iceRing.position.set(p.x, y + 0.1 + bob, p.z);
      }
      if (m.iceGem) {
        m.iceGem.setEnabled(frozen);
        m.iceGem.position.set(p.x, y + 2.1 + bob, p.z);
        m.iceGem.rotation.y = nowSec * 2;
      }
    });
    // Kehityskierros 1: korkeiden kristallien näkyvyys —
    // koukulla kerätty piilotetaan, muut näkyvät (kupoli
    // aina, koska se on ulottumattomissa).
    for (const { mesh, def } of highCrystalMeshes) {
      const c = peli.highCrystals.find((x) => x.id === def.id);
      mesh.setEnabled(!!c && c.state === "field");
    }
    // Kehityskierros 1: karuselli pyörii + valo skaalautuu
    // palautettujen kristallien mukaan (peliKaruselliNopeus
    // / peliProgress); 13/13 = täysi vauhti + valot.
    carouselAngle += peliKaruselliNopeus(peli) * dt;
    carouselNode.rotation.y = carouselAngle;
    carouselLight.intensity = peliProgress(peli) * 1.2;
    // Kehityskierros 1: vaaran reunahehku — jahtaava ihminen
    // ≤6 m: punainen reuna näkyvissä, muuten piilossa.
    if (dangerGlowEl) dangerGlowEl.style.opacity = peli.warning ? "1" : "0";
    if (wizardRenderer) {
      // Korjauskierros 5, kohta 3: haavoittumattomuus EI saa
      // piilottaa taikuria — setEnabled-vilkkuminen (8 Hz, juuri
      // + hattu piiloon vuorotellen) näytti kuvakaappauksissa
      // siltä kuin 3.0 katoaisi 3D:stä kokonaan (selaintarkistus
      // 2026-12-24, katosi kahdesti valinnan jälkeen, palasi
      // vasta vaihdettaessa takaisin V1:een — 2 s vilkkuminen
      // ehti päättyä vaihdon aikana). Skaalapulssi (1 / 0,92)
      // pitää taikurin näkyvissä ja välkkyy silti. Juuren
      // enabled omistavat nyt vain setCharacter30 (hahmo) ja
      // setPovMode (POV) — yksi omistaja per tila.
      const inv = peli.phase === "play" && peli.time < (peli.invulnerableUntil || 0);
      const s = karttapohjaInvulnerabilityScale({ invulnerable: inv, nowSec });
      if (wizardRenderer.root?.scaling?.set) wizardRenderer.root.scaling.set(s, s, s);
    }
  }
  // Korjauskierros 5, kohta 4: "Yritä uudestaan" / "Pelaa
  // uudestaan" palautti aiemmin vain elämät — taikuri jäi
  // jumipaikkaan (esim. suojatielle (13,43)). Uudelleenkäynnistys
  // palauttaa taikurin aloitussijaintiin (20, 46) H0405-laiturille,
  // kävelytilaan, ja napsauttaa kameran perään.
  function resetWizardToStart() {
    if (wiz.mode === "ride") alightTram();
    if (wiz.mode === "cab") exitCab(); // vain kun ovi on tasanteella
    if (wiz.mode === "climb") { wiz.mode = "walk"; wiz.climbPhase = 0; }
    if (wiz.mode === "cab") { wiz.mode = "walk"; wiz.inCab = false; if (povMode) setPovMode(false); }
    setWalkTarget(null);
    // Korjauskierros 6, kohta 3: suuntima tyhjenee — setWalkTarget(null)
    // kutsuu vain setWalking(false), eikä suuntima elä demossa
    // vaan apuikkunassa. HUOM: älä siirrä tätä setWalkTargetin
    // sisään — clearBearingTarget kutsuu onWalkTarget(null):ia,
    // joka kutsuisi setWalkTarget(null):ia takaisin (silmukka).
    try { mapWindow?.clearBearingTarget?.(); } catch { /* suuntima on vapaaehtoinen */ }
    roadsterState = { ...ROADSTER_START, speed: 0 };
    roadster.setPose(roadsterState);
    vehicleExitRequested = false;
    wiz.mode = "walk";
    const spawn = roadster.exitPosition();
    wiz.x = spawn.x; wiz.z = spawn.z; wiz.y = groundYAt(wiz.x, wiz.z); wiz.yaw = roadsterState.yaw;
    flightVerticalInput = 0;
    wiz.vy = 0; wiz.airborne = false; wiz.tramKey = null; wiz.seat = null;
    wiz.onPlatform = false; wiz.inCab = false; wiz.moving = false;
    wizardSnapTarget = true;
    runtime.camera.radius = 14; cameraFollowTargetRadius = 14;
    updateWizardButtons();
    setWalkTarget(null);
  }
  // Seikka-peli: tapahtumat (tason vaihto / peli ohi / voitto).
  // Keräys/palautus näkyvät HUDissa joka ruudulla, joten niille
  // ei tarvita erillistä ilmoitusta.
  let peliOverlayAction = null;
  let peliToastUntil = 0;
  let peliToastTimer = null;
  // Kehityskierros 1: ennätykset aloitusnäkymässä (paneelin
  // rivi) — päivitetään pelin alussa ja kun ennätys muuttuu.
  function updateGameRecords() {
    const el = document.querySelector("#gameRecords");
    if (!el || !peli?.records) return;
    el.textContent = `🏆 Paras: taso ${peli.records.bestLevel} · Voitot: ${peli.records.wins}`;
  }
  // Kehityskierros 1: vaaran reunahehku (punainen reuna, kun
  // jahtaava ihminen on ≤6 m) — elementti karttapohja.html:ssä.
  const dangerGlowEl = document.querySelector("#dangerGlow");
  function showPeliToast(text) {
    const el = document.querySelector("#gameToast");
    if (!el) return;
    el.textContent = text;
    el.style.display = "block";
    el.setAttribute("aria-hidden", "false");
    peliToastUntil = Date.now() + 2600;
    // Korjauskierros 2: ilmoitus piiloutuu AJASTIMELLA, ei vain
    // askelsilmukan tarkistuksella — kosketusilmoitus jäi
    // ruudulle ~30 min, koska piilotus (stepWizardin rivillä
    // 2106) ei koskaan lauennut (askel heitti virheen / peli
    // oli ohi, jolloin askelta ei ajettu). Uusi ilmoitus nollaa
    // vanhan ajastimen.
    if (peliToastTimer) clearTimeout(peliToastTimer);
    peliToastTimer = setTimeout(() => { hidePeliToast(); peliToastUntil = 0; peliToastTimer = null; }, 2600);
  }
  function hidePeliToast() {
    const el = document.querySelector("#gameToast");
    if (peliToastTimer) { clearTimeout(peliToastTimer); peliToastTimer = null; }
    peliToastUntil = 0;
    if (!el) return;
    el.style.display = "none";
    el.setAttribute("aria-hidden", "true");
  }
  function showPeliOverlay(title, text, btnLabel, action) {
    const overlay = document.querySelector("#gameOverlay");
    if (!overlay) return;
    document.querySelector("#gameOverlayTitle").textContent = title;
    document.querySelector("#gameOverlayText").textContent = text;
    document.querySelector("#gameOverlayBtn").textContent = btnLabel;
    peliOverlayAction = action;
    overlay.style.display = "flex";
    overlay.setAttribute("aria-hidden", "false");
  }
  function hidePeliOverlay() {
    const overlay = document.querySelector("#gameOverlay");
    if (!overlay) return;
    overlay.style.display = "none";
    overlay.setAttribute("aria-hidden", "true");
    peliOverlayAction = null;
  }
  function onPeliEvent(ev) {
    if (ev.type === "levelUp") {
      showPeliToast(`Taso ${ev.level}/${SENATINTORI_PELI_TASOJA}! Kentällä on nyt ${ev.crystals} kristallia — ihmiset nopeampia.`);
      playAani("levelUp");
      // Kehityskierros 1: yötaso — kartan yökierto (klo 23)
      // käyttöön, kun taso vaihtuu yötasoksi (3, 6, 9, 12);
      // päivällä palataan keskipäivään (klo 12).
      applyPeliNight();
      updateGameRecords();
    } else if (ev.type === "gameOver") {
      // Korjauskierros 2: ilmoitus pois pelin päättyessä (ennen
      // kosketusilmoitus peitti 3D:n keskustan game overin läpi).
      hidePeliToast();
      showPeliOverlay("Peli ohi", `Elämät loppuivat tasolla ${ev.level}/${SENATINTORI_PELI_TASOJA}. Kristallit odottavat yhä kentällä. Paras: taso ${peli.records.bestLevel} · Voitot: ${peli.records.wins}.`, "Yritä uudestaan", () => {
        peli = resetPeli();
        resetWizardToStart();
        hidePeliOverlay();
        savePeli(window.localStorage, peli);
        saveProgress30();
        saveProgressV1();
      });
      updateGameRecords();
    } else if (ev.type === "won") {
      hidePeliToast();
      showPeliOverlay("Voitit!", `Kaikki 13 tasoa läpäisty — 13 kristallia palautettu karuselliin. Tori on taas taikurin! Paras: taso ${peli.records.bestLevel} · Voitot: ${peli.records.wins}.`, "Pelaa uudestaan", () => {
        peli = resetPeli();
        resetWizardToStart();
        hidePeliOverlay();
        savePeli(window.localStorage, peli);
        saveProgress30();
        saveProgressV1();
      });
      playAani("won");
      updateGameRecords();
    } else if (ev.type === "collected") {
      playAani("collected");
    } else if (ev.type === "delivered") {
      playAani("levelUp");
    } else if (ev.type === "touched") {
      showPeliToast("💔 Ihminen kosketti taikuria — yksi elämä pois!");
      playAani("touched");
    } else if (ev.type === "frozen") {
      // Kehityskierros 1: loitsu jäädytti ihmiset.
      showPeliToast(`❄️ Loitsu jäädytti ${ev.count} ihmistä!`);
      playAani("frozen");
    } else if (ev.type === "danger") {
      playAani("danger");
    } else if (ev.type === "hookCollected") {
      // Kehityskierros 1: koukku nappasi korkean kristallin
      // (healed: palautti elämän, jos elämiä oli alle 3).
      showPeliToast(ev.healed ? "🪝 Koukku nappasi kristallin — elämä palautui!" : "🪝 Koukku nappasi kristallin korkealta!");
      playAani("collected");
    }
  }
  // Kehityskierros 1: yötason valaistus. Joka kolmas taso
  // (3, 6, 9, 12) on yötaso — dayNight-moduulin yökierto
  // (23:00); muuten keskipäivä (12:00). Pelin alussa (lataus)
  // sama sovellus. Ihmisten himmennys + kristallien kirkas
  // hehku tehdään syncPeliMeshesissä (emissive).
  function applyPeliNight() {
    const night = peliIsNightLevel(peli.level);
    const hour = night ? 23 : 12;
    dayNight.setHour(hour);
    // Yötaso omistaa kellonajan myös apuikkunassa (23:00,
    // auto pois) — muuten tallennettu kellonaika peittäisi
    // yötason käynnistyksessä.
    mapWindow.setTimeOfDay(hour, false);
  }
  // Ohjainlaatikot (2026-12-23, vaihe 2b): Taikuri aina,
  // Ratikka/Nosturi vain kun niiden nappi on näkyvissä.
  function updateControlBoxes() {
    const display = {};
    for (const box of KARTTAPOHJA_BOXES) {
      for (const id of box.buttonIds) {
        const btn = document.querySelector(`#${id}`);
        if (btn) display[id] = btn.style.display;
      }
    }
    for (const box of KARTTAPOHJA_BOXES) {
      const el = boxElements.get(box.id);
      if (el) el.style.display = karttapohjaBoxVisible(box, display) ? "" : "none";
    }
  }
  function saveBoxPrefs() {
    writeKarttapohjaBoxPrefs(window.localStorage, boxPrefs);
  }
  // Irrotetun laatikon asettelu: fixed + tallennettu paikka,
  // rajattuna näkyvään alueeseen; sarakkeessa oleva laatikko
  // on staattinen (ei left/top/position-tyyliä).
  function applyBoxLayout(id) {
    const el = boxElements.get(id);
    if (!el) return;
    const state = boxPrefs[id];
    if (state && Number.isFinite(state.left) && Number.isFinite(state.top)) {
      const pos = karttapohjaClampIntoVisibleRect(
        { left: state.left, top: state.top },
        { width: el.offsetWidth || 200, height: el.offsetHeight || 120 },
        karttapohjaVisibleRect(window));
      el.style.position = "fixed";
      el.style.left = pos.left + "px";
      el.style.top = pos.top + "px";
      el.style.zIndex = "3";
    } else {
      el.style.position = "";
      el.style.left = "";
      el.style.top = "";
      el.style.zIndex = "";
    }
  }
  function setBoxCollapsed(id, collapsed) {
    const el = boxElements.get(id);
    if (!el) return;
    if (collapsed) el.dataset.collapsed = "true";
    else delete el.dataset.collapsed;
    boxPrefs = { ...boxPrefs, [id]: { ...(boxPrefs[id] || {}), collapsed } };
    saveBoxPrefs();
  }
  // Raahaus otsikkokahvasta (kosketus + hiiri): laatikko
  // irtoaa sarakkeesta heti vedon alkaessa. Tuplanapautus
  // otsikkoon palauttaa laatikon sarakkeeseen.
  function onBoxDragStart(event, id) {
    if (event?.button !== undefined && event.button !== 0) return;
    if (event.target?.closest?.("[data-box-collapse]")) return;
    const el = boxElements.get(id);
    if (!el) return;
    const rect = el.getBoundingClientRect?.();
    const left = rect?.left ?? 0, top = rect?.top ?? 0;
    el.style.position = "fixed";
    el.style.left = left + "px";
    el.style.top = top + "px";
    el.style.zIndex = "3";
    boxDrag = { id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left, top, moved: false };
  }
  function onBoxDragMove(event) {
    if (!boxDrag) return;
    if (event.pointerId !== undefined && boxDrag.pointerId !== undefined && event.pointerId !== boxDrag.pointerId) return;
    const el = boxElements.get(boxDrag.id);
    if (!el) { boxDrag = null; return; }
    const dx = (event.clientX ?? boxDrag.startX) - boxDrag.startX;
    const dy = (event.clientY ?? boxDrag.startY) - boxDrag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) boxDrag.moved = true;
    if (!boxDrag.moved) return;
    el.style.left = Math.round(boxDrag.left + dx) + "px";
    el.style.top = Math.round(boxDrag.top + dy) + "px";
  }
  function onBoxDragEnd(event) {
    if (!boxDrag) return;
    const drag = boxDrag;
    boxDrag = null;
    const el = boxElements.get(drag.id);
    if (!el) return;
    if (!drag.moved) {
      // Napautus otsikkoon: tuplanapautus (< 350 ms) telakoi
      // laatikon takaisin sarakkeeseen.
      const now = Date.now();
      const last = boxLastTapAt.get(drag.id) || 0;
      boxLastTapAt.set(drag.id, now);
      if (now - last < 350) {
        boxPrefs = { ...boxPrefs, [drag.id]: { ...(boxPrefs[drag.id] || {}), collapsed: !!(boxPrefs[drag.id]?.collapsed), left: null, top: null } };
        saveBoxPrefs();
        applyBoxLayout(drag.id);
      }
      return;
    }
    const pos = karttapohjaClampIntoVisibleRect(
      { left: parseInt(el.style.left, 10), top: parseInt(el.style.top, 10) },
      { width: el.offsetWidth || 200, height: el.offsetHeight || 120 },
      karttapohjaVisibleRect(window));
    el.style.left = pos.left + "px";
    el.style.top = pos.top + "px";
    boxPrefs = { ...boxPrefs, [drag.id]: { ...(boxPrefs[drag.id] || {}), collapsed: !!(boxPrefs[drag.id]?.collapsed), left: pos.left, top: pos.top } };
    saveBoxPrefs();
  }
  // Irrotetut laatikot rajataan näkyvään alueeseen zoom/
  // resize-muutoksissa (näyttö vain — kotipaikka säilyy).
  function clampBoxesIntoView() {
    for (const id of boxElements.keys()) {
      const state = boxPrefs[id];
      if (state && Number.isFinite(state.left) && Number.isFinite(state.top)) applyBoxLayout(id);
    }
  }
  function initControlBoxes() {
    for (const box of KARTTAPOHJA_BOXES) {
      const el = document.querySelector(`[data-box="${box.id}"]`);
      if (!el) continue;
      boxElements.set(box.id, el);
      if (boxPrefs[box.id]?.collapsed) el.dataset.collapsed = "true";
      applyBoxLayout(box.id);
      el.querySelector("[data-box-collapse]")?.addEventListener("click", (event) => {
        event.stopPropagation();
        setBoxCollapsed(box.id, el.dataset.collapsed !== "true");
      });
      el.querySelector(".ctrl-box-header")?.addEventListener("pointerdown", (event) => onBoxDragStart(event, box.id));
    }
    window.addEventListener("pointermove", onBoxDragMove);
    window.addEventListener("pointerup", onBoxDragEnd);
    window.addEventListener("pointercancel", onBoxDragEnd);
    updateControlBoxes();
  }
  // Puhelinvalikot — yhdistelmäuudistus (2026-12-23): vetolaatikko
  // + tiivistetty infopaneeli kapealla näytöllä. Leveällä vanha
  // asettelu (paneeli auki, laatikot sarakkeessa) säilyy; kapea
  // tarkistetaan joka kerta (ikkunan koon muutos / zoom).
  function saveValikotPrefs() {
    valikotPrefs = { drawerOpen, panelExpanded };
    writeKarttapohjaValikotPrefs(window.localStorage, valikotPrefs);
  }
  function applyValikotLayout() {
    narrowLayout = karttapohjaNarrowLayout({ width: window.innerWidth, height: window.innerHeight });
    const panel = document.querySelector("#panel");
    if (panel) {
      if (karttapohjaPanelCollapsed({ narrow: narrowLayout, panelExpanded })) panel.dataset.collapsed = "true";
      else delete panel.dataset.collapsed;
    }
    const actions = document.querySelector("#actions");
    if (actions) actions.dataset.drawer = narrowLayout && drawerOpen ? "open" : "closed";
    const backdrop = document.querySelector("#drawerBackdrop");
    if (backdrop) backdrop.dataset.open = narrowLayout && drawerOpen ? "true" : "false";
    const menuBtn = document.querySelector("#menuBtn");
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", narrowLayout && drawerOpen ? "true" : "false");
      // Yksi komentopainike (Mika 2026-12-23 17:53): kapealla
      // "✦ Toimi" avaa tilannekohtaisen toimintovalikon;
      // leveällä nappi on piilossa (vanha "☰ Valikko" -teksti).
      menuBtn.textContent = !narrowLayout ? "☰ Valikko" : (drawerOpen ? "✕ Sulje" : "✦ Toimi");
    }
    if (narrowLayout) applyVisibleViewportLayout();
  }
  function setDrawer(open) {
    drawerOpen = !!open;
    saveValikotPrefs();
    applyValikotLayout();
  }
  function togglePanel() {
    // Vain kapealla: leveällä paneeli on aina auki.
    if (!narrowLayout) return;
    panelExpanded = !panelExpanded;
    saveValikotPrefs();
    applyValikotLayout();
  }
  // Vetolaatikon pyyhkäisy kahvasta (kosketus + hiiri): veto alas
  // seuraa sormea; yli 60 px veto sulkee, lyhyt veto palautuu.
  function onDrawerSwipeStart(event) {
    if (event?.button !== undefined && event.button !== 0) return;
    if (event.target?.closest?.(".drawer-close")) return;
    drawerSwipe = { pointerId: event.pointerId, startY: event.clientY };
    const actions = document.querySelector("#actions");
    if (actions) actions.style.transition = "none";
  }
  function onDrawerSwipeMove(event) {
    if (!drawerSwipe) return;
    if (event.pointerId !== undefined && drawerSwipe.pointerId !== undefined && event.pointerId !== drawerSwipe.pointerId) return;
    const dy = (event.clientY ?? drawerSwipe.startY) - drawerSwipe.startY;
    const actions = document.querySelector("#actions");
    if (actions && dy > 0) actions.style.transform = `translateY(${Math.round(dy)}px)`;
  }
  function onDrawerSwipeEnd(event) {
    if (!drawerSwipe) return;
    const swipe = drawerSwipe;
    drawerSwipe = null;
    const actions = document.querySelector("#actions");
    if (actions) { actions.style.transition = ""; actions.style.transform = ""; }
    if (karttapohjaDrawerSwipeClose({ startY: swipe.startY, endY: event.clientY ?? swipe.startY })) setDrawer(false);
  }
  function initValikot() {
    document.querySelector("#menuBtn")?.addEventListener("click", () => setDrawer(!drawerOpen));
    document.querySelector("#drawerBackdrop")?.addEventListener("click", () => setDrawer(false));
    document.querySelector(".drawer-close")?.addEventListener("click", () => setDrawer(false));
    // Valikko sulkeutuu valinnalla (2026-12-23, yksi
    // komentopainike): kapealla jokainen toimintovalikon
    // napin napautus sulkee laatikon — paitsi ohjaamon
    // pitonapit (kääntö/koukku), joita pidetään pohjassa
    // toistuvasti; ne eivät ole valintoja vaan pito-ohjaimia.
    document.querySelector("#actions")?.addEventListener("click", (event) => {
      if (!narrowLayout || !drawerOpen) return;
      const btn = event.target?.closest?.("button");
      if (!btn) return;
      if (["wizardSlewLeftBtn", "wizardSlewRightBtn", "wizardHookUpBtn", "wizardHookDownBtn"].includes(btn.id)) return;
      setDrawer(false);
    });
    const handle = document.querySelector(".drawer-handle");
    handle?.addEventListener("pointerdown", onDrawerSwipeStart);
    window.addEventListener("pointermove", onDrawerSwipeMove);
    window.addEventListener("pointerup", onDrawerSwipeEnd);
    window.addEventListener("pointercancel", onDrawerSwipeEnd);
    document.querySelector("#title")?.addEventListener("click", togglePanel);
    window.addEventListener("resize", () => { applyValikotLayout(); });
    applyValikotLayout();
  }
  // Taikurin silmistä päälle/pois: päällä seuranta pois ja taikurin
  // meshit piiloon (kamera on pään sisällä), pois päältä takaisin
  // seurantaan (säde + käytävän suunta kyydissä, kohde napsaistaan).
  function setPovMode(on) {
    if (!wizardRenderer || freeCameraTest) return;
    povMode = on;
    if (on) {
      followWizard = false;
      povLookYaw = 0;
      povLookPitch = 0;
      wizardRenderer.root.setEnabled(false);
      wizardRenderer.hatRoot.setEnabled(false);
    } else {
      wizardRenderer.root.setEnabled(!hideWizardsForGhostTest);
      wizardRenderer.hatRoot.setEnabled(!hideWizardsForGhostTest);
      followWizard = true;
      runtime.camera.radius = wiz.mode === "ride" ? WIZARD_FOLLOW_RADIUS_RIDE : WIZARD_FOLLOW_RADIUS_WALK;
      if (wiz.mode === "ride") {
        const tram = trams.find((t) => t.key === wiz.tramKey);
        if (tram) aimRideCamera(tram);
      }
      wizardSnapTarget = true;
    }
    updateWizardButtons();
  }
  // POV-kamera joka ruutu: silmät juuren päällä, katse taikurin
  // suuntaan (+ käyttäjän veto) — kävellessä wiz.yaw, kyydissä
  // ratikan keulan suunta. ArcRotate: paikka = kohde + säde·offset,
  // offset = (cos α·sin β, cos β, sin α·sin β) = -katse, säde =
  // kohteen etäisyys -> kamera on silmien paikalla. Kohde
  // muokataan paikallaan (ei sijoituksena — sama rebuild-ansa
  // kuin seurantakamerassa, 2026-12-18).
  function updatePovCamera() {
    if (!wizardRenderer) return;
    const p = wizardRenderer.root.position;
    const eye = [p.x, p.y + WIZARD_EYE_HEIGHT, p.z];
    let baseYaw = wiz.yaw;
    if (wiz.mode === "ride") {
      const tram = trams.find((t) => t.key === wiz.tramKey);
      if (tram) baseYaw = tramWorldYaw(tram.run.pose().headingRad);
    } else if (wiz.mode === "cab") {
      baseYaw = CRANE_CAB.seatYaw + craneSlew; // ohjaamossa katse istuimen suuntaan (itään + kääntö)
    }
    const yaw = baseYaw + povLookYaw;
    const pitch = Math.max(-1.2, Math.min(1.2, povLookPitch));
    const fwd = [
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ];
    const d = POV_TARGET_DISTANCE;
    const rawTarget = [eye[0] + fwd[0] * d, eye[1] + fwd[1] * d, eye[2] + fwd[2] * d];
    // POV-turvaverkko (korjauskierros 3, kohta g): raahaus
    // harmaannutti näkymän — kohde painui maan alle / kartan
    // ulkopuolelle (katse taivaaseen = tasainen harmaa tausta).
    const clamped = karttapohjaPovCameraClamp({
      wizard: { x: eye[0], y: eye[1], z: eye[2] },
      target: rawTarget,
    });
    const target = clamped?.target || rawTarget;
    const dist = clamped?.distance ?? d;
    // Suunta rajatusta kohteesta (beta/alpha sen mukaan).
    const cf = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
    const cl = Math.hypot(cf[0], cf[1], cf[2]) || 1;
    cf[0] /= cl; cf[1] /= cl; cf[2] /= cl;
    runtime.camera.target.x = target[0];
    runtime.camera.target.y = target[1];
    runtime.camera.target.z = target[2];
    runtime.camera.radius = dist;
    runtime.camera.beta = Math.acos(Math.max(-1, Math.min(1, -cf[1])));
    runtime.camera.alpha = Math.atan2(-cf[2], -cf[0]);
  }
  function toggleAngelFlight() {
    if (wiz.mode === "walk") {
      setWalkTarget(null);
      const takeoffGroundY = groundYAt(wiz.x, wiz.z);
      wiz.mode = "fly";
      // Pehmeä 1,8 s lentoonlähtö maan pinnalta; ei 3,5 m:n pystysuuntaista hyppyä.
      wiz.y = takeoffGroundY;
      wiz.flightTakeoff = {
        fromY: takeoffGroundY,
        targetY: takeoffGroundY + 3.5,
        elapsed: 0,
        duration: 1.8,
      };
      wiz.airborne = true;
      wiz.moving = false;
      flightVerticalInput = 0;
      runtime.camera.radius = 12;
      cameraFollowTargetRadius = 12;
    } else if (wiz.mode === "fly") {
      const landingY = groundYAt(wiz.x, wiz.z);
      if (collidesAt(wiz.x, wiz.z, wizardObstacles, 0.32, landingY ?? WIZARD_GROUND_Y)) {
        showPeliToast("Laskeudu avoimelle alueelle.");
        return;
      }
      wiz.mode = "walk";
      wiz.y = landingY ?? WIZARD_GROUND_Y;
      wiz.flightTakeoff = null;
      wiz.airborne = false;
      wiz.moving = false;
      flightVerticalInput = 0;
      runtime.camera.radius = WIZARD_FOLLOW_RADIUS_WALK;
      cameraFollowTargetRadius = WIZARD_FOLLOW_RADIUS_WALK;
    }
    wizardSnapTarget = true;
    updateWizardButtons();
  }
  function toggleRoadster() {
    if (wiz.mode === "drive") {
      vehicleExitRequested = true;
      updateWizardButtons();
      return;
    }
    if (!roadsterCanEnter(roadsterState, wiz)) return;
    vehicleExitRequested = false;
    setWalkTarget(null);
    wiz.mode = "drive";
    const seat = roadster.seatPosition();
    wiz.x = seat.x; wiz.z = seat.z; wiz.y = seat.y; wiz.yaw = roadsterState.yaw;
    wiz.moving = false; wiz.airborne = false; flightVerticalInput = 0;
    followWizard = true; wizardSnapTarget = true;
    runtime.camera.radius = 14; cameraFollowTargetRadius = 14;
    updateWizardButtons();
  }
  function stepWizard() {
    // Vapaa kamerakoe ei päivitä piilotettua hahmoa lainkaan.
    if (!wizardRenderer || freeCameraTest) return;
    const now = Date.now();
    // Puhelimen välilehti voi palatessa tuottaa pitkän kehyksen.
    // Rajaa yksittäinen peliaskeleen aika 100 ms:iin, ettei hahmo
    // nykäise pitkää matkaa tai törmäystarkistus hyppää esteen yli.
    const dt = Math.min(Math.max((now - wizardLastTick) / 1000, 0), 0.1);
    wizardLastTick = now;
    const nowSec = now / 1000;
    if (wiz.mode === "drive") {
      const axes = wizardWalkControl.readAxes();
      roadsterState = stepRoadsterState(roadsterState, vehicleExitRequested ? { x: 0, y: 0, brake: true } : axes, dt, (x, z) => collidesAt(x, z, wizardObstacles, 1.9, 0));
      roadster.setPose(roadsterState, dt, vehicleExitRequested ? 0 : axes.x);
      const seat = roadster.seatPosition();
      wiz.x = seat.x; wiz.z = seat.z; wiz.y = seat.y; wiz.yaw = roadsterState.yaw;
      if (vehicleExitRequested && Math.abs(roadsterState.speed) < 0.12) {
        vehicleExitRequested = false;
        const out = roadster.exitPosition();
        wiz.mode = "walk"; wiz.x = out.x; wiz.z = out.z; wiz.y = out.y;
        wiz.yaw = roadsterState.yaw; wiz.moving = false; wiz.airborne = false;
        wizardSnapTarget = true;
        runtime.camera.radius = WIZARD_FOLLOW_RADIUS_WALK;
        cameraFollowTargetRadius = WIZARD_FOLLOW_RADIUS_WALK;
      }
    }
    // Taikurin Kaivuri — kauko-ohjaus (Mika 2026-12-31 18:55):
    // taikuri kävelee jalassa omalla joystickillaan ja
    // seurantakamerallaan; koneen AJO/OHJAUS-tikku ajaa konetta
    // itsenäisesti vain 30 m säteellä. Koneen liike ei liikuta
    // taikuria eikä taikurin liike konetta. Etutyötikku on oma
    // joystickinsa (kaivuriWorkStick); kaivu joka ruudulla.
    if (kaivuriRemoteActive()) {
      const axes = kaivuriDriveAxes;
      if (Math.abs(axes.x) > 0.08 || Math.abs(axes.y) > 0.08) {
        kaivuri.setFrontSupports(false);
        if (kaivuri.state.connected) kaivuri.setRearSupports(false);
      }
      // Ylös = eteenpäin, kuten takatikku ja Raksa: joystickin y on
      // näytön y (positiivinen alaspäin), joten kaasu on -axes.y.
      // (Ennen: axes.y, eli ylös-veto ajoi konetta taaksepäin.)
      const prevKaivuriX = kaivuri.root.position.x, prevKaivuriZ = kaivuri.root.position.z;
      kaivuri.driveControl(-axes.y, axes.x, dt);
      // Puskulevy työntää kasoja (levy alhaalla + liike).
      pushKaivuriMoundsWithDozer(
        kaivuri.root.position.x - prevKaivuriX, kaivuri.root.position.z - prevKaivuriZ, dt);
      // Kasat seuraavat maata (kaivu niiden alla painaa ne alas).
      for (const mound of kaivuriMounds) syncKaivuriMoundMesh(mound);
      // Kone seuraa maata akseleillaan: kasan päälle noustaan,
      // monttuun vajotaan, portaat kiivetään (2027-01-02, Mika).
      // (Ennen: vain keskipisteen kenttäkorkeus, joten kone ajoi
      // kasojen ja portaiden läpi.)
      updateKaivuriGroundFollow();
      kaivuriBucketCut(dt);
    }
    // Automaattikaivuu (Mika 2027-01-02 16:32): koneen ohjelma —
    // jatkuu vaikka taikuri jäisi 30 m kantaman ulkopuolelle
    // (manuaalinen kauko-ohjaus portitetaan yllä erikseen).
    if (kaivuriAuto.running) runKaivuriAuto(dt);
    if (wiz.mode === "drive") {
      const passengerSeat = roadster.passengerSeatPosition();
      reaperPassengerRenderer.root.position = new Babylon.Vector3(passengerSeat.x, passengerSeat.y, passengerSeat.z);
      reaperPassengerRenderer.root.rotation = new Babylon.Vector3(0, roadsterState.yaw, 0);
      reaperPassengerRenderer.root.setEnabled(true);
      reaperPassengerRenderer.update({ mode: "passenger" });
    } else {
      reaperPassengerRenderer.root.setEnabled(false);
    }
    if (wiz.mode === "walk") {
      const walkFromX = wiz.x, walkFromZ = wiz.z;
      // Kameran suuntainen liike (eteen = kamerasta poispäin).
      const camDir = runtime.camera.target.subtract(runtime.camera.position);
      const fwd = [camDir.x, 0, camDir.z];
      const fl = Math.hypot(fwd[0], fwd[2]) || 1;
      fwd[0] /= fl; fwd[2] /= fl;
      // Lue oikea akseli kameran omasta maailmamatriisista.
      // Tämä huomioi myös oikeakätisen Babylon-skenen; käsin
      // johdettu X/Z-ristitulo kääntyi siinä helposti vasemmalle.
      const cameraRight = runtime.camera.getDirection(new Babylon.Vector3(1, 0, 0));
      const rightLength = Math.hypot(cameraRight.x, cameraRight.z) || 1;
      const right = [cameraRight.x / rightLength, 0, cameraRight.z / rightLength];
      const sampledWalk = wizardWalkControl.read({
        forward: { x: fwd[0], z: fwd[2] },
        right: { x: right[0], z: right[2] },
      });
      lastWalkDiagnostics = {
        character, mode: wiz.mode,
        before: { x: wiz.x, z: wiz.z },
        active: sampledWalk.active, run: sampledWalk.run,
        move: { x: sampledWalk.move.x, z: sampledWalk.move.z },
        input: null, after: null, rendered: null,
      };
      // Manuaalinen liike peruuttaa kävelyn kohteeseen.
      const manualMove = sampledWalk.active;
      if (manualMove && walkTarget) setWalkTarget(null);
      let input = sampledWalk.move;
      // Kävely 2D-kartan kohteeseen: ilman manuaalista syötettä
      // suunta on suoraan kohteeseen (maailman koordinaateissa —
      // kameraan suhteutettu syöte korvataan suoralla suunnalla).
      // Loitsun/emoten aikana 3.0:n tilakone pysäyttää liikkeen
      // itse (taikuri30Step palauttaa moving:false) ja kävely
      // jatkuu toiminnon jälkeen; V1 kävelee heilauttaessakin.
      if (walkTarget && !manualMove) {
        // Reitin välipisteet (korjauskierros 3, kohta a):
        // ohjataan nykyiseen välipisteeseen, ei suoraan
        // kohteeseen — suora viiva pysähtyi seinään (tasku
        // 17,22). Välipiste vaihtuu, kun taikuri on sen luona
        // tai on jo ohittanut sen (seuraava on lähempänä).
        let steer = walkTarget;
        if (walkWaypoints && walkWaypointIndex < walkWaypoints.length) {
          steer = walkWaypoints[walkWaypointIndex];
          const dCur = Math.hypot(steer.x - wiz.x, steer.z - wiz.z);
          const next = walkWaypoints[walkWaypointIndex + 1];
          if (dCur < KARTTAPOHJA_WALK_ARRIVE_M
            || (next && Math.hypot(next.x - wiz.x, next.z - wiz.z) < dCur)) {
            walkWaypointIndex++;
            if (walkWaypointIndex < walkWaypoints.length) steer = walkWaypoints[walkWaypointIndex];
          }
        }
        const dir = karttapohjaWalkDirection(wiz.x, wiz.z, steer.x, steer.z);
        if (!dir) {
          // Perillä: tyhjennä kohde (reititin vei tikkaiden luo).
          setWalkTarget(null);
        } else input = { x: dir.x, z: dir.z };
      }
      if (character === REAPER_ID) {
        let actionReq = null;
        if (reaperScytheReq) { actionReq = "scythe"; reaperScytheReq = false; }
        else if (reaperHoodRatReq) { actionReq = "hoodRat"; reaperHoodRatReq = false; }
        lastWalkResolution = null;
        wiz = stepReaperCharacter(wiz, { move: input, run: sampledWalk.run, action: actionReq }, dt, {
          groundYAt,
          resolveMove: (fromX, fromZ, toX, toZ) => {
            const resolved = resolveWizardMove(fromX, fromZ, toX, toZ, wizardObstacles, {
              groundYAt, stairsAt: kirkkoPortaatAlueella, airborne: false,
            });
            lastWalkResolution = {
              from: { x: fromX, z: fromZ },
              proposed: { x: toX, z: toZ },
              resolved: { x: resolved.x, z: resolved.z },
              blocked: Math.hypot(resolved.x - toX, resolved.z - toZ) > 1e-4,
            };
            return { x: resolved.x, z: resolved.z };
          },
        });
        wiz.x = Math.max(-165, Math.min(165, wiz.x));
        wiz.z = Math.max(-145, Math.min(145, wiz.z));
        if (lastWalkDiagnostics) {
          lastWalkDiagnostics.input = { x: input.x, z: input.z };
          lastWalkDiagnostics.after = { x: wiz.x, z: wiz.z, moving: !!wiz.moving };
          lastWalkDiagnostics.collision = lastWalkResolution;
        }
      } else if (character === TAIKURI30_ID) {
        // Taikuri 3.0: tilakone (kävely/juoksu/hyppy/loitsu/emotet) +
        // törmäykset kirjaston estäjiin (world.obstacles()).
        const run = sampledWalk.run;
        let actionReq = null;
        if (spellReq30) { actionReq = "spell"; spellReq30 = false; }
        else if (bowReq30) { actionReq = "bow"; bowReq30 = false; }
        else if (victoryReq30) { actionReq = "victory"; victoryReq30 = false; }
        else if (ripaskaReq30) { actionReq = "ripaska"; ripaskaReq30 = false; }
        const prevAction = wiz.action?.kind || null;
        wiz = taikuri30Step(wiz, { move: input, run, jump: jumpReq30, action: actionReq }, dt, { groundYAt, stairsAt: kirkkoPortaatAlueella, colliders: wizardObstacles });
        jumpReq30 = false;
        if (prevAction !== "spell" && wiz.action?.kind === "spell") spellsCast++;
        // Kehityskierros 1: loitsu jäädyttää lähimmät ihmiset —
        // jäädytyspyyntö peliaskeleeseen taikurin paikalta.
        if (prevAction !== "spell" && wiz.action?.kind === "spell") freezeReq = { x: wiz.x, z: wiz.z };
        if (prevAction !== wiz.action?.kind && wiz.action && wiz.action.kind !== "spell") emotesUsed++;
        wiz.x = Math.max(-165, Math.min(165, wiz.x));
        wiz.z = Math.max(-145, Math.min(145, wiz.z));
        if (lastWalkDiagnostics) {
          lastWalkDiagnostics.input = { x: input.x, z: input.z };
          lastWalkDiagnostics.after = { x: wiz.x, z: wiz.z, moving: !!wiz.moving };
        }
        if (wiz.onPlatform) {
          wiz.x = Math.max(CRANE_PLATFORM.x0 + 0.2, Math.min(CRANE_PLATFORM.x1 - 0.2, wiz.x));
          wiz.z = Math.max(CRANE_PLATFORM.z0 + 0.2, Math.min(CRANE_PLATFORM.z1 - 0.2, wiz.z));
        }
        if (now - lastSave30 > 5000) { saveProgress30(); lastSave30 = now; }
      } else {
      const bx = wiz.x, bz = wiz.z;
      // Hyppy (V1, 2026-12-23 korjauskierros, kohta C): V1:n
      // logiikassa ei ole hyppyä, joten se toteutetaan tässä
      // haarassa samoin arvoin kuin 3.0:lla (v0 4,5 m/s, g 12).
      // Välilyönti on V1:llä yhä heilautus — hyppy on napista.
      if (jumpReqV1 && !wiz.airborne) { wiz.vy = 4.5; wiz.airborne = true; }
      jumpReqV1 = false;
      wiz = moveWizard(wiz, input, dt);
      // Törmäys kuten 3.0:lla (2026-12-23: V1:llä ei ollut
      // törmäystä lainkaan — käveli seinien läpi). Pyyhkäisty
      // tarkistus + reunasääntö (portaat/terassi) samalla
      // kutsulla; koskee sekä joystick- että pitkäpainallus-
      // kävelyä, sillä molemmat kulkevat tämän haaran kautta.
      const resolved = resolveWizardMove(bx, bz, wiz.x, wiz.z, wizardObstacles, { groundYAt, stairsAt: kirkkoPortaatAlueella, airborne: wiz.airborne });
      wiz = { ...wiz, x: resolved.x, z: resolved.z, moving: wiz.moving && resolved.moved };
      // Rajaa kaupungin alueelle (330×290 m).
      wiz.x = Math.max(-165, Math.min(165, wiz.x));
      wiz.z = Math.max(-145, Math.min(145, wiz.z));
      // Kävelyanimaation vaihe etenee MATKAN mukaan (ei ajan), jotta
      // jalat eivät liuku; amplitudi on nopeuden suhde eli joystickin
      // vedon suuruus (pieni veto = pieni askel, täysi veto = täysi
      // askel). Amplitudi pehmenee, jotta pysähdys ei napsauta
      // jalkoja takaisin neutraaliin.
      const walked = Math.hypot(wiz.x - bx, wiz.z - bz);
      wiz.walkPhase = (wiz.walkPhase || 0) + walked / 0.6 * Math.PI;
      const targetAmp = wiz.moving ? Math.min(1, Math.hypot(input.x, input.z)) : 0;
      wiz.walkAmp = (wiz.walkAmp || 0) + (targetAmp - (wiz.walkAmp || 0)) * Math.min(1, dt * 8);
      // Tasanteella ei saa kävellä reunan yli (40 m pudotus) —
      // ainoa reitti alas on tikkaat ("Kiipeä alas" -painike).
      // Rajoitus ulottuu tikkaiden yläpäähän asti (z 68,28),
      // jotta alas kiipeäminen onnistuu tasanteelta.
      if (wiz.onPlatform) {
        wiz.x = Math.max(CRANE_PLATFORM.x0 + 0.2, Math.min(CRANE_PLATFORM.x1 - 0.2, wiz.x));
        wiz.z = Math.max(CRANE_PLATFORM.z0 + 0.2, Math.min(CRANE_PLATFORM.z1 - 0.2, wiz.z));
      }
      // Korkeus on absoluuttinen kuten 3.0:lla (portaat/terassi
      // nousevat alla); render käyttää wiz.y:tä suoraan.
      // Ilmassa hyppy integroidaan (painovoima 12) ja laskeudutaan
      // maan pinnalle — laskeutumispaikka tarkistetaan, ettei
      // taikuri laskeudu seinän sisään (kuten 3.0:n turvaverkko).
      if (wiz.airborne) {
        wiz.vy = (wiz.vy ?? 0) - 12 * dt;
        wiz.y = (wiz.y ?? groundYAt(wiz.x, wiz.z)) + wiz.vy * dt;
        const ground = groundYAt(wiz.x, wiz.z);
        if (wiz.y <= ground) {
          if (collidesAt(wiz.x, wiz.z, wizardObstacles, 0.3, ground)) { wiz.x = bx; wiz.z = bz; }
          wiz.y = groundYAt(wiz.x, wiz.z);
          wiz.vy = 0; wiz.airborne = false;
        }
      } else {
        wiz.y = groundYAt(wiz.x, wiz.z);
      }
      if (now - lastSaveV1 > 5000) { saveProgressV1(); lastSaveV1 = now; }
      }
      // Seinään jumittunut kävely kohteeseen (2026-12-23, kohta A):
      // jos taikuri ei etene lainkaan 10 kehykseen (eikä ole
      // loitsun/emoten pysäyttämä), kohde tyhjennetään — taikuri
      // pysähtyy seinään eikä työnnä sitä ikuisesti. Liuku seinää
      // pitkin etenee yhä, joten se ei tyhjennä kohdetta.
      if (walkTarget && !manualMove && !wiz.action) {
        if (Math.hypot(wiz.x - walkFromX, wiz.z - walkFromZ) < 1e-9) {
          if (++walkBlockedFrames >= 10) setWalkTarget(null);
        } else {
          walkBlockedFrames = 0;
        }
      } else {
        walkBlockedFrames = 0;
      }
    }
    if (wiz.mode === "fly") {
      const fromX = wiz.x, fromZ = wiz.z;
      const camDir = runtime.camera.target.subtract(runtime.camera.position);
      const fwdLen = Math.hypot(camDir.x, camDir.z) || 1;
      const fwd = { x: camDir.x / fwdLen, z: camDir.z / fwdLen };
      const cameraRight = runtime.camera.getDirection(new Babylon.Vector3(1, 0, 0));
      const rightLen = Math.hypot(cameraRight.x, cameraRight.z) || 1;
      const right = { x: cameraRight.x / rightLen, z: cameraRight.z / rightLen };
      const sampledFly = wizardWalkControl.read({ forward: fwd, right });
      const vertical = Math.max(-1, Math.min(1,
        flightVerticalInput + Number(wizardWalkControl.keys.has("Space"))
        - Number(wizardWalkControl.keys.has("ControlLeft") || wizardWalkControl.keys.has("ControlRight"))));
      if (walkTarget) setWalkTarget(null);
      wiz = stepReaperCharacter(wiz, {
        move: sampledFly.move, run: false, mode: "fly", vertical,
      }, dt, {
        groundYAt,
        resolveMove: (x0, z0, x1, z1, movementMode, movementY) => {
          const resolved = resolveWizardMove(x0, z0, x1, z1, wizardObstacles, {
            groundYAt: () => movementY,
            airborne: movementMode === "fly",
          });
          return { x: resolved.x, z: resolved.z };
        },
      });
      wiz.mode = "fly";
      wiz.x = Math.max(-165, Math.min(165, wiz.x));
      wiz.z = Math.max(-145, Math.min(145, wiz.z));
      if (lastWalkDiagnostics) {
        lastWalkDiagnostics = {
          character, mode: "fly", before: { x: fromX, z: fromZ },
          active: sampledFly.active, run: false,
          move: { x: sampledFly.move.x, z: sampledFly.move.z },
          input: { x: sampledFly.move.x, z: sampledFly.move.z },
          after: { x: wiz.x, z: wiz.z, y: wiz.y, moving: !!wiz.moving },
          rendered: null,
        };
      }
    }
    if (wiz.mode === "climb") {
      // Kiipeäminen: W/↑ ylös, S/↓ alas, joystickin pystyveto
      // samaan suuntaan. Yläpäässä astutaan tasanteelle,
      // alapäässä takaisin maahan kävelemään.
      const sampledAxes = wizardWalkControl.readAxes();
      const up = sampledAxes.y;
      wiz = climbStep(wiz, { up }, dt);
      if (wiz.atTop) {
        wiz.mode = "walk";
        wiz.onPlatform = true;
        wiz.x = CRANE_LADDER.x;
        wiz.z = CRANE_PLATFORM.z1 - 1.0; // tasanteen keskellä (67,5)
        wiz.yaw = Math.PI; // käänny katsomaan torille (pohjoiseen)
        wiz.y = CRANE_PLATFORM.y; // absoluuttinen korkeus (tasanteen pinta)
        wizardSnapTarget = true;
      } else if (wiz.atBottom) {
        wiz.mode = "walk";
        wiz.onPlatform = false;
        wiz.y = WIZARD_GROUND_Y;
      }
    }
    if (wiz.mode === "cab-enter") {
      // Lyhyt näkyvä sisäänkäynti: ovelta istuimelle, tasaisesti
      // ohjaamon lattian korkeudella. 0,85 s riittää erottuvaan
      // askellukseen ilman että käyttö tuntuu hitaalta.
      const duration = 0.85;
      wiz.cabEntryT = Math.min(duration, (wiz.cabEntryT || 0) + dt);
      const t = wiz.cabEntryT / duration;
      const eased = t * t * (3 - 2 * t);
      const from = wiz.cabEntryFrom || { x: CRANE_CAB.doorX, y: CRANE_CAB.floorY, z: CRANE_CAB.doorZ, yaw: 0 };
      const targetYaw = CRANE_CAB.seatYaw + craneSlew;
      wiz.x = from.x + (CRANE_CAB.seatX - from.x) * eased;
      wiz.y = from.y + (CRANE_CAB.floorY - from.y) * eased;
      wiz.z = from.z + (CRANE_CAB.seatZ - from.z) * eased;
      wiz.yaw = from.yaw + wrapAngle(targetYaw - from.yaw) * eased;
      wiz.climbPhase = t * Math.PI * 2;
      if (t >= 1) {
        wiz.mode = "cab";
        wiz.inCab = true;
        wiz.x = CRANE_CAB.seatX;
        wiz.y = CRANE_CAB.floorY;
        wiz.z = CRANE_CAB.seatZ;
        wiz.yaw = targetYaw;
        wiz.moving = false;
        delete wiz.cabEntryFrom;
        delete wiz.cabEntryT;
        wizardSnapTarget = true;
        updateWizardButtons();
      }
    }
    if (wiz.mode === "cab") {
      // Nosturin kääntö ohjaamosta: A/D (tai nuolet) + joystickin
      // vaakaveto + kääntönappulat (pito). Taikuri kääntyy
      // ohjaamon mukana (istuin on maston akselilla, joten paikka
      // ei muutu, vain suunta). Yläosan meshit kääntyvät solmun
      // mukana (craneTop.rotation.y).
      const sampledAxes = wizardWalkControl.readAxes();
      let slew = sampledAxes.x + craneSlewButtons;
      craneSlew = slewStep(craneSlew, slew, dt);
      if (craneTop) craneTop.rotation.y = craneSlew;
      wiz.yaw = CRANE_CAB.seatYaw + craneSlew;
      // Koukun nosto/lasku ohjaamosta: W/↑ ylös, S/↓ alas,
      // joystickin pystyveto (ylös = nosto) + koukunappulat (pito).
      // Kuorma roikkuu koukussa kiinni, vaijerit venyvät vaunun
      // ja plokin väliin. Ohjainsauvat kallistuvat syötteen mukaan
      // (vasen = kääntö sivulle, oikea = koukku eteen/taakse).
      let hook = sampledAxes.y + craneHookButtons;
      craneHookInput = Math.max(-1, Math.min(1, hook));
      craneSlewInput = Math.max(-1, Math.min(1, slew));
      craneHookY = hookStep(craneHookY, craneHookInput, dt);
      applyCraneTrolley(craneTrolleyOffsetM);
      applyCraneHook(craneHookY - CRANE_HOOK.hookY0);
      const tilts = cabStickTilts(craneSlewInput, craneHookInput);
      if (craneStickLeft) craneStickLeft.rotation.x = tilts.left;
      if (craneStickRight) craneStickRight.rotation.z = tilts.right;
    }
    // Seikka-peli (2026-12-23): pelin askel taikurin liikkeen
    // jälkeen — ihmiset jahtaavat, keräys/palautus/kosketus.
    // Vain kävellessä (walk) kerätään, palautetaan ja kosketetaan;
    // kyydissä/tikkailla/ohjaamossa ihmiset jahtaavat yhä
    // taikurin (x, z) -paikkaa maan tasalla.
    // Kehityskierros 1: loitsu jäädyttää (freeze-syöte loitsun
    // alkaessa, vain 3.0); ohjaamossa koukku/kuorma keräävät
    // korkeita kristalleja (hook/load-maailmanpaikat).
    const hookWorld = wiz.mode === "cab"
      ? craneTopPointAt([CRANE_HOOK.trolleyX + craneTrolleyOffsetM, craneHookY, CRANE_HOOK.trolleyZ], craneSlew) : null;
    const loadWorld = hookWorld ? [hookWorld[0], hookLoadY(craneHookY), hookWorld[2]] : null;
    const peliResult = peliStep(peli, {
      wizard: { x: wiz.x, z: wiz.z, y: wiz.mode === "walk" ? (wiz.y ?? groundYAt(wiz.x, wiz.z)) : 0 },
      active: wiz.mode === "walk",
      dt,
      freeze: freezeReq,
      hook: hookWorld ? { x: hookWorld[0], y: hookWorld[1], z: hookWorld[2] } : null,
      load: loadWorld ? { x: loadWorld[0], y: loadWorld[1], z: loadWorld[2] } : null,
    }, { colliders: peliPeopleColliders, groundYAt: peliGroundYAt });
    freezeReq = null;
    peli = peliResult.state;
    for (const ev of peliResult.events) onPeliEvent(ev);
    syncPeliMeshes(nowSec, dt);
    if (peliToastUntil && now > peliToastUntil) { hidePeliToast(); peliToastUntil = 0; }
    if (waveT >= 0) waveT += dt;
    if (waveT > 2.2) waveT = -1;
    if (bowT >= 0) bowT += dt;
    if (bowT > 1.6) bowT = -1; // D16V-bow-klippi on 1,6 s
    if (character === REAPER_ID) {
      reaperRenderer.update({
        moving: !!wiz.moving, walkPhase: wiz.climbPhase ?? wiz.walkPhase ?? 0,
        walkAmp: wiz.walkAmp || 0, mode: wiz.mode === "cab-enter" ? "climb" : wiz.mode, action: wiz.action,
      });
      if (wiz.mode === "drive") {
        const seat = roadster.seatPosition();
        reaperRenderer.root.position.set(seat.x, seat.y - 0.43, seat.z);
        reaperRenderer.root.rotation.y = roadsterState.yaw;
      } else if (wiz.mode === "ride") {
        const tram = trams.find((t) => t.key === wiz.tramKey);
        if (tram) {
          const pose = tram.run.pose();
          const wp = tramLocalToWorld(pose, [wiz.seat.x, TRAM_FLOOR_Y, wiz.seat.z]);
          reaperRenderer.root.position.set(wp[0], wp[1], wp[2]);
          reaperRenderer.root.rotation.y = tramWorldYaw(pose.headingRad);
        }
      } else if (wiz.mode === "ride") {
        // Enkeli seuraa liikkuvan ratikan istuinta joka ruudulla.
        // Pelkkä wiz.x/z jää laiturin lähtöpaikkaan, joten ilman tätä
        // hahmo näytti jäävän pysäkille vaikka tila oli jo "ride".
        const tram = trams.find((t) => t.key === wiz.tramKey);
        if (tram && wiz.seat) {
          const pose = tram.run.pose();
          const wp = tramLocalToWorld(pose, [wiz.seat.x, TRAM_FLOOR_Y, wiz.seat.z]);
          reaperRenderer.root.position.set(wp[0], wp[1], wp[2]);
          reaperRenderer.root.rotation.y = tramWorldYaw(pose.headingRad);
        }
      } else {
        const y = wiz.mode === "cab" ? CRANE_CAB.floorY : (wiz.y ?? groundYAt(wiz.x, wiz.z));
        reaperRenderer.root.position.set(wiz.x, y, wiz.z);
        reaperRenderer.root.rotation.y = wiz.yaw;
      }
      if (lastWalkDiagnostics && (wiz.mode === "walk" || wiz.mode === "fly")) {
        reaperRenderer.root.computeWorldMatrix?.(true);
        const p = reaperRenderer.root.getAbsolutePosition?.() ?? reaperRenderer.root.position;
        lastWalkDiagnostics.rendered = { x: p.x, y: p.y, z: p.z };
      }
    } else {
      const live = cloneParts(wizardRenderer.wizard);
      if (wiz.mode === "ride" || wiz.mode === "cab" || wiz.mode === "drive") {
        sitPose(live);
        if (waveT >= 0) wizardModel.D16V.pose(live, { clip: "wave" }, waveT);
        else idlePose(live); // rento asento myös istuessa (kädet syliin)
      } else if (waveT >= 0 && wiz.mode !== "climb") {
        wizardModel.D16V.pose(live, { clip: "wave" }, waveT);
      } else if (bowT >= 0 && wiz.mode !== "climb" && character !== TAIKURI30_ID) {
        // V1:n kumarrus (D16V "bow"); 3.0:n kumarrus on alempana
        // tilakoneen bowPose-kutsuna, ei tässä.
        wizardModel.D16V.pose(live, { clip: "bow" }, bowT);
      } else if (wiz.mode === "climb") {
        wizardModel.D16V.pose(live, { clip: "idle" }, nowSec);
      } else {
        wizardModel.D16V.pose(live, { clip: "idle" }, nowSec);
        idlePose(live); // rento normaaliasento — ei laatikon kantoa (Mika 2026-12-19)
      }
      // Taikuri 3.0 (vain walk-tilassa): loitsu/emotet korvaavat
      // heilautuksen; sauva selästä käteen ja takaisin. Pohja on
      // yllä oleva idle + rento, toiminto poseerataan sen päälle.
      let bowTilt30 = 0;
      let sparkK30 = 0;
      if (character === TAIKURI30_ID && wiz.mode === "walk" && wiz.action) {
        const a = wiz.action;
        if (a.kind === "spell") {
          const mix = spellMix(a.t);
          wizardModel.D16V.pose(live, { clip: "point" }, a.t);
          wandToHand(live, mix.draw * (1 - mix.back));
          sparkK30 = mix.spark;
        } else if (a.kind === "bow") {
          bowPose(live, a.t / 1.2);
          bowTilt30 = bowAngle(a.t / 1.2);
        } else if (a.kind === "victory") {
          victoryPose(live, a.t / 2.0);
        } else if (a.kind === "ripaska") {
          ripaskaPose(live, a.t / 2.4);
        }
      }
      // Sauvan koristeet takaisin sauvan akselille (3.0): heilautus
      // (D16V-wave) siirtää sauvan käteen suoraan, loitsu wandToHandin
      // kautta — koristeet seuraavat kummassakin. V1:llä ei vaikutusta.
      recenterWandDecorations(live);
      // Kävelyanimaatio: askeleet + käsien vastatahti (vaihe matkan
      // mukaan, amplitudi nopeuden mukaan). Sormet johdetaan tämän
      // jälkeen posetetuista kämmenistä, joten ne seuraavat mukana.
      if (wiz.mode === "walk" && (wiz.walkAmp || 0) > 0.01) {
        walkPose(live, wiz.walkPhase || 0, wiz.walkAmp || 0);
      }
      // Kiipeämisasento: kädet kurkottavat vuorotellen ylös, jalat
      // astuvat askelmalle — vaihe kiivetyn matkan mukaan (kuten kävely).
      if (wiz.mode === "climb") {
        climbPose(live, wiz.climbPhase || 0);
      }
      const freshFingers = wizardModel.D16W.fingers(live);
      for (let i = 0; i < freshFingers.length && wizardRenderer.fingerStart + i < live.length; i++) {
        live[wizardRenderer.fingerStart + i] = freshFingers[i];
      }
      // Sormiotteet (Mika 2026-12-19): sauva heilautuksessa (oikea
      // käsi) ja tikkaat kiivetessä (molemmat kädet puolan ympärillä).
      if (waveT >= 0) gripFingers(live, "Oikea", 1);
      if (wiz.mode === "climb") { gripFingers(live, "Oikea", 1); gripFingers(live, "Vasen", 1); }
      // 3.0:n loitsu: oikea käsi puristaa sauvan ympärille (vahvempi ote).
      if (character === TAIKURI30_ID && wiz.mode === "walk" && wiz.action?.kind === "spell" && spellMix(wiz.action.t).point) gripFingers30(live, "Oikea", 1);
      wizardRenderer.sync(live);
      if (wiz.mode === "drive") {
        const seat = roadster.seatPosition();
        wizardRenderer.root.position = new Babylon.Vector3(seat.x, seat.y, seat.z);
        wizardRenderer.root.rotation = new Babylon.Vector3(0, roadsterState.yaw, 0);
        if (spark30) { spark30.setEnabled(false); sparkLight30.intensity = 0; }
      } else if (wiz.mode === "ride") {
        // Kyydissä loitsun kipinä sammuu (toiminto jatkuu vasta
        // poistuttaessa, sauva on selässä istuessa).
        if (spark30) { spark30.setEnabled(false); sparkLight30.intensity = 0; }
        const tram = trams.find((t) => t.key === wiz.tramKey);
        if (tram) {
          const pose = tram.run.pose();
          const wp = tramLocalToWorld(pose, [wiz.seat.x, TRAM_FLOOR_Y, wiz.seat.z]);
          wizardRenderer.root.position = new Babylon.Vector3(wp[0], wp[1], wp[2]);
          wizardRenderer.root.rotation = new Babylon.Vector3(0, tramWorldYaw(pose.headingRad), 0);
          // Käännä kameraa ratikan mukana: käytävän suunnan maailmankulma
          // kasvaa suunnan mukana, joten alpha kasvaa saman verran.
          // Käyttäjän oma kierto säilyy, sillä lisätään vain ratikan
          // muutos — kamera ei hyppää takaisin käytävälle, jos käyttäjä
          // on kiertänyt sen muualle.
          if (followWizard) {
            if (wizardLastHeading === null) wizardLastHeading = pose.headingRad;
            let dh = pose.headingRad - wizardLastHeading;
            while (dh > Math.PI) dh -= 2 * Math.PI;
            while (dh < -Math.PI) dh += 2 * Math.PI;
            runtime.camera.alpha += dh;
            wizardLastHeading = pose.headingRad;
          }
        }
      } else {
        // Korkeus on absoluuttinen (wiz.y): kävelyssä V1:n y
        // napsautetaan groundYAt:iin ja 3.0:n y tulee
        // taikuri30Stepistä — portaat/terassi nousevat alla.
        // Tikkailla korkeus on kiipeämisen tila (wiz.y) — groundYAt
        // palauttaisi maan (0,06 m), koska tikkaiden kohta on
        // tasanteen rajauksen sisällä mutta onPlatform on jo nollattu.
        // Ohjaamossa korkeus on ohjaamon lattia (40,25 m): istuin
        // on tasanteen rajauksen ulkopuolella (z 30), joten
        // groundYAt palauttaisi maan.
        const y = wiz.mode === "climb"
          ? wiz.y
          : wiz.mode === "cab"
            ? CRANE_CAB.floorY
            : (wiz.y ?? groundYAt(wiz.x, wiz.z)) + ((wiz.walkAmp || 0) > 0.01 ? Math.abs(Math.sin(wiz.walkPhase || 0)) * 0.04 * (wiz.walkAmp || 0) : 0);
        wizardRenderer.root.position = new Babylon.Vector3(wiz.x, y, wiz.z);
        wizardRenderer.root.rotation = new Babylon.Vector3(0, wiz.yaw, 0);
        if (lastWalkDiagnostics && (wiz.mode === "walk" || wiz.mode === "fly")) {
          wizardRenderer.root.computeWorldMatrix?.(true);
          const p = wizardRenderer.root.getAbsolutePosition?.() ?? wizardRenderer.root.position;
          lastWalkDiagnostics.rendered = { x: p.x, y: p.y, z: p.z };
        }
        // Kumarrus: hattu kallistuu mukana (3.0).
        if (wizardRenderer.hatRoot) wizardRenderer.hatRoot.rotation = new Babylon.Vector3(bowTilt30 * Math.PI / 180, 0, 0);
        // Kipinä sauvan kärkeen loitsun osoituksen aikana (3.0).
        if (spark30 && sparkK30 > 0.01) {
          const wand = live.find((p) => p.name === "Taikurin sauva");
          const tip = wand?.points?.[1];
          if (tip) {
            const c = Math.cos(wiz.yaw), s = Math.sin(wiz.yaw);
            const world = [tip[0] * c + tip[2] * s + wiz.x, tip[1] + y, -tip[0] * s + tip[2] * c + wiz.z];
            spark30.setEnabled(true);
            spark30.position = new Babylon.Vector3(...world);
            spark30.scaling = new Babylon.Vector3(sparkK30, sparkK30, sparkK30);
            sparkLight30.position = new Babylon.Vector3(...world);
            sparkLight30.intensity = 2 * sparkK30;
            // Kristallihehku samaan paikkaan: sininen oktaedri, joka
            // kasvaa osoituksen aikana (0,7–1,6×), + sininen valo.
            if (crystalGlow30) {
              const g = 0.7 + 0.9 * sparkK30;
              crystalGlow30.setEnabled(true);
              crystalGlow30.position = new Babylon.Vector3(...world);
              crystalGlow30.scaling = new Babylon.Vector3(g, g, g);
              crystalLight30.position = new Babylon.Vector3(...world);
              crystalLight30.intensity = 3 * sparkK30;
            }
          }
        } else if (spark30) {
          spark30.setEnabled(false);
          sparkLight30.intensity = 0;
          if (crystalGlow30) {
            crystalGlow30.setEnabled(false);
            crystalLight30.intensity = 0;
          }
        }
      }
  
    }
    if (wiz.mode === "drive") {
      runtime.camera.alpha = roadsterState.yaw - Math.PI / 2;
      runtime.camera.beta = 1.12;
      runtime.camera.radius = Math.max(12, Math.min(16, runtime.camera.radius || 14));
      cameraFollowTargetRadius = 14;
    }
    if (povMode) {
      updatePovCamera();
    } else if (followWizard) {
      const p = wizardRenderer.root.position;
      const desired = new Babylon.Vector3(p.x, p.y + 1.1, p.z);
      // Kohde PAIKALLEEN, ei sijoituksena: suora
      // `runtime.camera.target = ...` kutsuisi Babylonin
      // ArcRotateCamera-target-setteriä, joka kutsuu setTargetia,
      // ja se ilman cloneAlphaBetaRadiusia kutsuu
      // rebuildAnglesAndRadiusia — se laskee säteen/kulmat VANHASTA
      // kameran paikasta + uudesta kohteesta, joten kamera ei
      // liikkuisi taikurin mukana vaan jäisi paikalleen ja säde
      // kasvaisi kohteen karatessa (yleisnäkymä kyydissä,
      // selaintarkistus 2026-12-18; sama ansa kuin
      // resetKarttapohjaCamera-kommentissa). Kenttien muokkaus
      // paikallaan ei laukaise setteriä, joten kulmat ja säde
      // säilyvät ja kamera siirtyy kohteen mukana.
      // Aikaperusteinen pehmennys: 60 FPS:llä sama 0,15 kuin aiemmin,
      // mutta kameran vaste ei riipu laitteen ruudunpäivitysnopeudesta.
      const followBlend = 1 - Math.pow(0.85, dt * 60);
      const next = wizardSnapTarget ? desired : Babylon.Vector3.Lerp(runtime.camera.target, desired, followBlend);
      runtime.camera.target.x = next.x;
      runtime.camera.target.y = next.y;
      runtime.camera.target.z = next.z;
      wizardSnapTarget = false;
      // Beta-raja (2026-12-23 korjauskierros, kohta G):
      // seurantakamera ei saa painua horisontin alle (beta > π/2) —
      // kamera menee maan/terassin alle ja 3D-näkymä on musta
      // tyhjiö (nosturin luona yöllä musta, päivällä sinivihreä
      // tyhjiö). POV-tila asettaa betan itse (katse ylös on
      // beta > π/2), joten raja koskee vain seurantaa.
      const maxFollowBeta = Math.PI / 2 - 0.02;
      if (runtime.camera.beta > maxFollowBeta) runtime.camera.beta = maxFollowBeta;
    }
    // Kameran turvaverkko (korjauskierros 2): raahaus ei saa
    // viedä kohdetta kartan ulkopuolelle (harmaa tyhjiö) eikä
    // beta horisontin alle vapaassakaan katselussa. POV asettaa
    // betan itse (katse ylös), joten verkko ohittaa sen.
    if ((wiz.mode === "walk" || wiz.mode === "fly" || wiz.mode === "drive") && !povMode && !freeCameraTest) {
      // Korjauskierros 5, kohta 5: käyttäjän zoomi (pinch/wheel
      // muuttaa sädettä suoraan) omaksutaan tavoitteeksi — ero
      // viimeksi kirjoitettuun säteeseen on käyttäjän syöte, ei
      // oma kirjoituksemme (oma kirjoitus on jo lastCameraRadiusWritten:ssa).
      if (lastCameraRadiusWritten !== null && Math.abs(runtime.camera.radius - lastCameraRadiusWritten) > 0.02) {
        cameraFollowTargetRadius = Math.max(6, Math.min(15, runtime.camera.radius));
      }
      // Seurantasäde 6–15 m (korjauskierros 3, kohta d):
      // tarkistaja mittasi 2–3 m, vaikka kierros 2 asetti 9 m —
      // sädettä ei rajattu missään, joten käyttäjän zoomi jäi
      // voimaan. Vapaa katselu (ei seurantaa) säilyttää 1–300 m.
      const safe = karttapohjaCameraSafety({
        beta: runtime.camera.beta,
        radius: runtime.camera.radius,
        target: [runtime.camera.target.x, runtime.camera.target.y, runtime.camera.target.z],
        wizard: { x: wiz.x, z: wiz.z },
        ...(followWizard ? { minRadius: 6, maxRadius: 15 } : {}),
      });
      runtime.camera.beta = safe.beta;
      runtime.camera.radius = safe.radius;
      runtime.camera.target.x = safe.target[0];
      runtime.camera.target.y = safe.target[1];
      runtime.camera.target.z = safe.target[2];
      // Okkluusiokatto (korjauskierros 6, kohta 7): joka ruutu
      // lasketaan säteen katto pylväistä + rakennuslaatikoista
      // (karttapohjaCameraOcclusionCap, map01.mjs) ja sädettä
      // palautetaan kohti min(tavoite, katto) 5 %/ruutu.
      // Korvaa kierroksen 3 binääriportin (`if (!occluded)`):
      // portti esti palautumisen koko okkluusion ajan, joten
      // lampurivillä säde snapasi 2 m:iin ja jäi sinne
      // puhelimen 16–21 FPS:llä useiksi sekunneiksi; lisäksi
      // rakennukset/ratikat eivät olleet okkluusioita lainkaan.
      // Katto on voimassa myös okkluusion aikana: kamera pysyy
      // esteen etupuolella, mutta palautuu heti kun este väistyy.
      const camPos = karttapohjaCameraPositionFromArc({
        alpha: runtime.camera.alpha, beta: runtime.camera.beta,
        radius: runtime.camera.radius,
        target: [runtime.camera.target.x, runtime.camera.target.y, runtime.camera.target.z],
      });
      let cameraLimit = cameraFollowTargetRadius;
      if (camPos) {
        const cap = karttapohjaCameraOcclusionCap({
          camera: camPos,
          wizard: { x: wiz.x, y: (wiz.y ?? groundYAt(wiz.x, wiz.z)) + 1.1, z: wiz.z },
          poles: cameraPoles,
          boxes: buildingBoxes,
        });
        if (cap) cameraLimit = Math.min(cameraFollowTargetRadius, cap.cap);
      }
      if (followWizard) {
        runtime.camera.radius += (cameraLimit - runtime.camera.radius) * 0.05;
      }
      lastCameraRadiusWritten = runtime.camera.radius;
    }
    updateWizardButtons();
  }
  // Syöte: näppäimet + joystick + napit (HTML:ssä #controls).
  // Taikuri 3.0:n syötepyynnöt (tilakone kuluttaa ne askeleella).
  let jumpReq30 = false, spellReq30 = false, bowReq30 = false, victoryReq30 = false, ripaskaReq30 = false;
  let reaperScytheReq = false, reaperHoodRatReq = false;
  let flightVerticalInput = 0;
  // Kehityskierros 1: loitsun jäädytyspyyntö (asetetaan loitsun
  // alkaessa, kulutetaan peliaskeleessa samalla ruudulla).
  let freezeReq = null;
  // V1:n hyppypyyntö (2026-12-23, kohta C): V1:n hyppy
  // toteutetaan demon V1-haarassa (ei tilakonetta).
  let jumpReqV1 = false;
  function onWizardKeyDown(e) {
    if (freeCameraTest) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    // X = vaihda näkymät (vain vaihtoehto kosketukselle:
    // iso "⇄ Vaihda näkymät" -painike + tuplanapautus).
    if (e.code === "KeyF" && (wiz.mode === "walk" || wiz.mode === "fly")) {
      toggleAngelFlight();
      e.preventDefault();
      return;
    }
    if (e.code === "KeyE" && (wiz.mode === "walk" || wiz.mode === "drive")) {
      toggleRoadster();
      e.preventDefault();
      return;
    }
    if (e.code === "KeyX") {
      if (mapWindow?.setSwapped) mapWindow.setSwapped(!mapWindow.getState().swapped);
      return;
    }
    wizardWalkControl.keyDown(e.code);
    if (character === REAPER_ID && wiz.mode === "walk") {
      if (e.code === "KeyL") reaperScytheReq = true;
      if (e.code === "KeyB") reaperHoodRatReq = true;
    } else if (character === TAIKURI30_ID && wiz.mode === "walk") {
      // 3.0: Välilyönti = hyppy, L = loitsu, B = kumarrus,
      // V = voitontanssi, R = ripaska, Shift = juoksu.
      if (e.code === "Space") { jumpReq30 = true; e.preventDefault(); }
      if (e.code === "KeyL") spellReq30 = true;
      if (e.code === "KeyB") bowReq30 = true;
      if (e.code === "KeyV") victoryReq30 = true;
      if (e.code === "KeyR") ripaskaReq30 = true;
    } else if (e.code === "Space") { waveT = 0; e.preventDefault(); }
  }
  function onWizardKeyUp(e) { if (!freeCameraTest) wizardWalkControl.keyUp(e.code); }
  window.addEventListener("keydown", onWizardKeyDown);
  window.addEventListener("keyup", onWizardKeyUp);
  const waveBtn = document.querySelector("#wizardWaveBtn");
  if (waveBtn) waveBtn.addEventListener("click", () => { waveT = 0; });
  const boardBtn = document.querySelector("#wizardBoardBtn");
  if (boardBtn) boardBtn.addEventListener("click", () => { const s = boardableTram(); if (s) boardTram(s); });
  const climbBtn = document.querySelector("#wizardClimbBtn");
  if (climbBtn) climbBtn.addEventListener("click", () => { startClimb(); });
  // Kävele nosturille (2026-12-23, kohta J): yksivaiheinen kävely
  // tikkaiden luo (CRANE_WALK_TARGET); reititin kiertää esteet
  // ja perille päästyä kohde tyhjenee (stepWizardin saapumishaara).
  const walkToCraneBtn = document.querySelector("#wizardWalkToCraneBtn");
  if (walkToCraneBtn) walkToCraneBtn.addEventListener("click", () => {
    // Korjauskierros 5: aina mahdollista mistä vain — ratikasta
    // pois, ohjaamosta ulos (vain kun ovi on tasanteella, muuten
    // jäädään ohjaamoon), kiipeäminen keskeytetään tikkaiden
    // juurelle, sitten kävely tikkaiden luo.
    if (wiz.mode === "ride") alightTram();
    if (wiz.mode === "cab") exitCab();
    if (wiz.mode === "climb") { wiz.mode = "walk"; wiz.climbPhase = 0; wiz.y = groundYAt(wiz.x, wiz.z); }
    if (wiz.mode !== "walk") return;
    setWalkTarget({ ...CRANE_WALK_TARGET });
  });
  const cabBtn = document.querySelector("#wizardCabBtn");
  if (cabBtn) cabBtn.addEventListener("click", () => { if (wiz.mode === "cab") exitCab(); else enterCab(); });
  // Nosturin kääntönappulat (pito): vain ohjaamossa näkyvissä.
  // pointerdown aloittaa käännön suuntaan, pointerup/leave/cancel
  // lopettaa — sama pito-malli kuin joystickin veto.
  function bindSlewButton(btn, dir) {
    if (!btn) return;
    btn.addEventListener("pointerdown", (e) => { craneSlewButtons = dir; e.preventDefault(); });
    const end = () => { if (craneSlewButtons === dir) craneSlewButtons = 0; };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointerleave", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("lostpointercapture", end);
  }
  bindSlewButton(document.querySelector("#wizardSlewLeftBtn"), -1);
  bindSlewButton(document.querySelector("#wizardSlewRightBtn"), 1);
  // Koukun nosto/laskunappulat (pito): vain ohjaamossa näkyvissä.
  // pointerdown aloittaa noston/laskun, pointerup/leave/cancel
  // lopettaa — sama pito-malli kuin kääntönappuloilla.
  function bindHookButton(btn, dir) {
    if (!btn) return;
    btn.addEventListener("pointerdown", (e) => { craneHookButtons = dir; e.preventDefault(); });
    const end = () => { if (craneHookButtons === dir) craneHookButtons = 0; };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointerleave", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("lostpointercapture", end);
  }
  bindHookButton(document.querySelector("#wizardHookUpBtn"), 1);
  bindHookButton(document.querySelector("#wizardHookDownBtn"), -1);
  const craneTrolleySlider = document.querySelector("#craneTrolleySlider");
  const craneTrolleyValue = document.querySelector("#craneTrolleyValue");
  if (craneTrolleySlider) {
    const syncCraneTrolley = () => {
      craneTrolleyOffsetM = craneTrolleyOffset(craneTrolleySlider.value);
      if (craneTrolleyValue) craneTrolleyValue.textContent =
        `${(CRANE_HOOK.trolleyX - CRANE_PIVOT.x + craneTrolleyOffsetM).toFixed(1)} m`;
    };
    craneTrolleySlider.addEventListener("input", syncCraneTrolley);
    craneTrolleySlider.addEventListener("change", syncCraneTrolley);
    syncCraneTrolley();
  }
  const alightBtn = document.querySelector("#wizardAlightBtn");
  if (alightBtn) alightBtn.addEventListener("click", () => { alightTram(); });
  const stopBtn = document.querySelector("#wizardStopBtn");
  if (stopBtn) stopBtn.addEventListener("click", () => { goToNearestStop(); });
  // Seikka-peli (2026-12-23): peli ohi / voitto -peitteen nappi
  // ("Yritä uudestaan" / "Pelaa uudestaan") — toiminto asetetaan
  // onPeliEventissä (peliOverlayAction).
  const gameOverlayBtn = document.querySelector("#gameOverlayBtn");
  if (gameOverlayBtn) gameOverlayBtn.addEventListener("click", () => { if (peliOverlayAction) peliOverlayAction(); });
  const followBtn = document.querySelector("#wizardFollowBtn");
  if (followBtn) followBtn.addEventListener("click", () => {
    if (freeCameraTest) return;
    // Taikurin silmistä päällä: ensin pois POV-tilasta (palauttaa
    // seurannan), ei pelkkää seurannan kytkentää sen alle.
    if (povMode) { setPovMode(false); return; }
    followWizard = !followWizard;
    if (followWizard && wizardRenderer) {
      runtime.camera.radius = wiz.mode === "ride" ? WIZARD_FOLLOW_RADIUS_RIDE : WIZARD_FOLLOW_RADIUS_WALK;
      // Seuranta takaisin päälle kyydissä: kamera taas käytävälle päin,
      // ettei se jää seinän puolelle vapaasta kiertelystä.
      if (wiz.mode === "ride") {
        const tram = trams.find((t) => t.key === wiz.tramKey);
        if (tram) aimRideCamera(tram);
      }
      wizardSnapTarget = true;
    }
    updateWizardButtons();
  });
  const povBtn = document.querySelector("#wizardPovBtn");
  if (povBtn) povBtn.addEventListener("click", () => { setPovMode(!povMode); });
  // Toimintonapit (Hyppy + Kumarrus molemmilla hahmoilla,
  // 2026-12-23 korjauskierros, kohta C): pyyntö ohjataan
  // hahmon mukaan — 3.0:n tilakoneeseen tai V1:n haaraan.
  const jumpBtn = document.querySelector("#wizardJumpBtn");
  if (jumpBtn) jumpBtn.addEventListener("click", () => { if (character === TAIKURI30_ID) jumpReq30 = true; else jumpReqV1 = true; });
  const spellBtn30 = document.querySelector("#wizardSpellBtn");
  if (spellBtn30) spellBtn30.addEventListener("click", () => { if (character === REAPER_ID) reaperScytheReq = true; else spellReq30 = true; });
  const bowBtn = document.querySelector("#wizardBowBtn");
  if (bowBtn) bowBtn.addEventListener("click", () => { if (character === REAPER_ID) reaperHoodRatReq = true; else if (character === TAIKURI30_ID) bowReq30 = true; else bowT = 0; });
  const victoryBtn30 = document.querySelector("#wizardVictoryBtn");
  if (victoryBtn30) victoryBtn30.addEventListener("click", () => { victoryReq30 = true; });
  const ripaskaBtn30 = document.querySelector("#wizardRipaskaBtn");
  if (ripaskaBtn30) ripaskaBtn30.addEventListener("click", () => { ripaskaReq30 = true; });
  const reaperSelectBtn = document.querySelector("#charReaperBtn");
  const taikuriSelectBtn = document.querySelector("#char30Btn");
  if (reaperSelectBtn) reaperSelectBtn.addEventListener("click", () => setCharacter30(REAPER_ID));
  if (taikuriSelectBtn) taikuriSelectBtn.addEventListener("click", () => setCharacter30(TAIKURI30_ID));
  window.addEventListener("pagehide", () => { saveProgress30(); saveProgressV1(); saveLastCharacter(window.localStorage, character); });
  // POV-katseen kääntö: veto kankaalla kääntää katsetta. ArcRotate-
  // kameran oma veto ohitetaan joka ruutu (alpha/beta/säde/kohde
  // asetetaan updatePovCamerassa), joten katse luetaan näistä.
  let povDrag = null;
  function onPovPointerDown(e) {
    if (!povMode) return;
    povDrag = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
  }
  function onPovPointerMove(e) {
    if (!povMode || !povDrag) return;
    const dx = (e.clientX ?? 0) - povDrag.x;
    const dy = (e.clientY ?? 0) - povDrag.y;
    povDrag = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
    povLookYaw -= dx * 0.005;
    povLookPitch = Math.max(-1.2, Math.min(1.2, povLookPitch - dy * 0.005));
  }
  function onPovPointerUp() { povDrag = null; }
  canvas.addEventListener("pointerdown", onPovPointerDown);
  canvas.addEventListener("pointermove", onPovPointerMove);
  canvas.addEventListener("pointerup", onPovPointerUp);
  canvas.addEventListener("pointercancel", onPovPointerUp);
  // Näppäimistö ilman erillistä klikkausta (korjauskierros 2):
  // WASD toimi vasta kun 3D-näkymää oli ensin klikattu, koska
  // canvasilla ei ollut fokusta (ei tabindexia). Kohdistus
  // latauksessa + aina kun kangasta kosketetaan/klikataan.
  const focusCanvas = () => { try { canvas.focus({ preventScroll: true }); } catch { /* fokus on best-effort */ } };
  canvas.addEventListener("pointerdown", focusCanvas);
  // Ikkunan blur tai sivun piiloutuminen nollaa kaikki ohjaussyötteet.
  // Dokumentin napautus palauttaa fokuksen canvasille.
  const resetWalkInput = () => {
    wizardWalkControl.reset();
    // Myös erilliset nosturin pitonapit nollataan: blur/visibility
    // voi kadottaa pointerup-tapahtuman ja jättää liikkeen päälle.
    craneSlewButtons = 0;
    craneHookButtons = 0;
    wizardJoySetKnob();
  };
  window.addEventListener("blur", resetWalkInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetWalkInput();
  });
  document.addEventListener("pointerdown", focusCanvas);
  focusCanvas();
  const stick = document.querySelector("#stick"), knob = document.querySelector("#knob");
  function wizardJoySetKnob() {
    if (!knob) return;
    knob.style.transform = `translate(${wizardJoy.x * 34}px, ${wizardJoy.y * 34}px)`;
  }
  function wizardJoyUpdate(e) {
    if (!stick || wizardWalkControl.getState().pointerId !== e.pointerId) return;
    const r = stick.getBoundingClientRect();
    const radius = Math.max(1, Math.min(r.width, r.height) / 2);
    let dx = (e.clientX - (r.left + r.width / 2)) / radius;
    let dy = (e.clientY - (r.top + r.height / 2)) / radius;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    if (!wizardWalkControl.pointerMove(e.pointerId, dx, dy)) return;
    wizardJoySetKnob();
  }
  function onWizardJoyDown(e) {
    e.preventDefault();
    if (!wizardWalkControl.pointerDown(e.pointerId)) return;
    try { stick?.setPointerCapture(e.pointerId); } catch { /* ikkunatason kuuntelu jatkaa */ }
    wizardJoyUpdate(e);
  }
  function onWizardJoyMove(e) {
    if (wizardWalkControl.getState().pointerId !== e.pointerId) return;
    wizardJoyUpdate(e);
  }
  function onWizardJoyEnd(e) {
    if (!wizardWalkControl.pointerUp(e?.pointerId)) return;
    wizardJoySetKnob();
  }
  if (stick && knob) {
    stick.addEventListener("pointerdown", onWizardJoyDown);
    // Veto toimii myös kaappauksen ulkopuolella (sormi liukuu tikun
    // päältä): ikkunan kuuntelijat jatkavat päivitystä, vaikka
    // pointermove ei enää osu tikkuun.
    window.addEventListener("pointermove", onWizardJoyMove);
    window.addEventListener("pointerup", onWizardJoyEnd);
    window.addEventListener("pointercancel", onWizardJoyEnd);
    window.addEventListener("lostpointercapture", onWizardJoyEnd);
  }
  updateWizardButtons();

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
    const t = cameraLookPoint();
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
    // Vapaassa tilassa target on vain hetkellinen suuntavektori:
    // FreeCamera.setTarget laskee suunnan, mutta ei tallenna kohdelukkoa.
    try {
      if (freeCameraTest) {
        runtime.camera.position.copyFrom(new Babylon.Vector3(...position));
        runtime.camera.setTarget(new Babylon.Vector3(...target));
      } else {
        resetKarttapohjaCamera(runtime.camera, position, target);
      }
    } catch (error) {
      console.error("Astral karttapohja: kameran asetus epäonnistui", error);
      errorBox.textContent = `Kameranäkymän vaihto epäonnistui: ${error.message || error}`;
      throw error;
    }
    applyChunkVisibility();
  }
  function setCameraView(name) {
    // Näkymän valinta apuikkunasta katkaisee taikurin seurannan
    // (muuten kamera hyppäisi heti takaisin taikuriin) — ja
    // ensin pois POV-tilasta (palauttaa taikurin meshit näkyviin).
    if (povMode) setPovMode(false);
    followWizard = false;
    updateWizardButtons();
    if (name === "start") {
      setCameraTo(framing.camera.position, framing.camera.target);
      return;
    }
    const view = VIEWS[name];
    if (view) setCameraTo(view.position, view.target);
  }

  // Veto 2D-kartalla (2026-12-23, 2D-navigointi): kameran kohde
  // siirtyy vedetyn pisteen alle. Kohde muokataan paikallaan,
  // kuten seurantakamerassa — suora sijoitus laukaisisi
  // Babylonin setTarget-rebuildin (kamera jäisi paikalleen,
  // säde kasvaisi). Seuranta katkeaa kuten näkymän valinnassa.
  function panCameraTo(x, z) {
    if (!runtime?.camera || !Number.isFinite(x) || !Number.isFinite(z)) return;
    if (povMode) setPovMode(false);
    followWizard = false;
    wizardSnapTarget = false;
    updateWizardButtons();
    if (freeCameraTest) {
      const focus = cameraLookPoint();
      runtime.camera.position.x += x - focus.x;
      runtime.camera.position.z += z - focus.z;
    } else {
      runtime.camera.target.x = x;
      runtime.camera.target.z = z;
    }
    updateWizardButtons();
  }

  // 3D-mini-ikkuna (vaihto 2026-12-23, Mika: apuikkuna vaihtaa
  // lennosta paikkaa pääikkunan kanssa, mobiili ensin): kun 2D
  // on koko ruudulla, 3D-canvas on kelluva mini-ikkuna.
  // Paneeli luodaan kerran; canvas siirretään sen ja bodyn
  // välillä — Babylon-moottoria ei luoda uudelleen, vain
  // core.resize() vaihdossa ja koonmuutoksessa. Kaikki paneelin
  // napit ovat vähintään 44 px kosketuskohteita.
  const mini3dPrefs = readKarttapohjaPrefs(window.localStorage);
  // Oletus-top mitataan otsikkorivistä kuten karttapaneelissa
  // (korjauskierros 6): paneelin ylärivi ei saa jäädä
  // ylätunnisteen peittoon.
  const mini3dDefault = (() => {
    const d = karttapohjaDefaultMini3dLayout({ width: window.innerWidth, height: window.innerHeight });
    try {
      const titleBottom = document.querySelector("#title")?.getBoundingClientRect?.().bottom ?? null;
      d.top = karttapohjaPanelDefaultTopFromTitle(titleBottom, d.top, karttapohjaVisibleRect(window));
    } catch { /* mittaus puuttuu -> oletus */ }
    return d;
  })();
  let mini3dLayout = {
    left: Number.isFinite(mini3dPrefs.mini3d?.left) ? mini3dPrefs.mini3d.left : mini3dDefault.left,
    top: Number.isFinite(mini3dPrefs.mini3d?.top) ? mini3dPrefs.mini3d.top : mini3dDefault.top,
    width: Number.isFinite(mini3dPrefs.mini3d?.width) ? mini3dPrefs.mini3d.width : mini3dDefault.width,
    height: Number.isFinite(mini3dPrefs.mini3d?.height) ? mini3dPrefs.mini3d.height : mini3dDefault.height,
  };
  let mini3dMinimized = mini3dPrefs.mini3d?.minimized === true;
  let mini3dPanel = null, mini3dWrap = null, mini3dBody = null, mini3dMinBtn = null;
  function saveMini3dPrefs() {
    const prefs = readKarttapohjaPrefs(window.localStorage);
    prefs.mini3d = { ...mini3dLayout, minimized: mini3dMinimized };
    writeKarttapohjaPrefs(window.localStorage, prefs);
  }
  function applyMini3dSize() {
    if (!mini3dPanel) return;
    mini3dPanel.style.width = mini3dLayout.width + "px";
    if (mini3dWrap) mini3dWrap.style.height = mini3dLayout.height + "px";
  }
  function applyMini3dVisibility() {
    if (!mini3dPanel) return;
    mini3dBody.style.display = mini3dMinimized ? "none" : "";
    if (mini3dMinBtn) mini3dMinBtn.textContent = mini3dMinimized ? "+" : "–";
  }
  function createMini3dPanel() {
    const panel = document.createElement("section");
    panel.className = "senatintori-3d-mini";
    panel.setAttribute("aria-label", "Senaatintorin 3D-näkymä (mini-ikkuna)");
    panel.style.cssText = "position:absolute;z-index:130;background:rgba(12,28,44,.84);border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:none;user-select:none;-webkit-user-select:none;display:none;overflow:auto;";
    panel.style.left = mini3dLayout.left + "px";
    panel.style.top = mini3dLayout.top + "px";
    panel.style.width = mini3dLayout.width + "px";
    panel.style.maxHeight = "calc(100dvh - 16px)";
    const header = document.createElement("div");
    header.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;position:sticky;top:0;z-index:3;background:rgba(12,28,44,.95);";
    const title = document.createElement("span");
    title.textContent = "🎥 3D-näkymä";
    title.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;";
    const mkBtn = (text, label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.setAttribute("aria-label", label);
      b.style.cssText = "flex:0 0 auto;min-width:44px;min-height:44px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
      return b;
    };
    const swapBtn = document.createElement("button");
    swapBtn.type = "button";
    swapBtn.textContent = "⇄ Vaihda näkymät";
    swapBtn.setAttribute("aria-label", "Vaihda näkymät: 3D takaisin koko ruudulle, 2D-kartta mini-ikkunaan");
    swapBtn.style.cssText = "flex:1 1 100%;min-width:44px;min-height:44px;padding:6px 10px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:700 14px system-ui;touch-action:manipulation;";
    const minBtn = mkBtn("–", "Pienennä 3D-mini-ikkuna");
    const resetBtn = mkBtn("⟲", "Palauta 3D-mini-ikkunan koko ja sijainti oletukseen");
    header.append(title, resetBtn, minBtn, swapBtn);
    const body = document.createElement("div");
    body.style.cssText = "padding:0 6px 6px;";
    const wrap = document.createElement("div");
    wrap.style.cssText = "width:100%;height:" + mini3dLayout.height + "px;border-radius:6px;overflow:hidden;background:#081426;";
    const sizeRow = document.createElement("div");
    sizeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 0 0;";
    const sizeLabel = document.createElement("span");
    sizeLabel.textContent = "Koko";
    const sizeMinus = mkBtn("−", "Pienennä 3D-mini-ikkunaa");
    const sizePlus = mkBtn("+", "Suurenna 3D-mini-ikkunaa");
    sizeRow.append(sizeLabel, sizeMinus, sizePlus);
    body.append(wrap, sizeRow);
    panel.append(header, body);
    document.body.append(panel);
    mini3dPanel = panel; mini3dWrap = wrap; mini3dBody = body; mini3dMinBtn = minBtn;
    panel.addEventListener("pointerdown", () => {
      panel.style.zIndex = "131";
      if (mapWindow?.element) mapWindow.element.style.zIndex = "130";
    });
    const toggleSwap = () => { if (mapWindow?.setSwapped) mapWindow.setSwapped(!mapWindow.getState().swapped); };
    swapBtn.addEventListener("click", toggleSwap);
    // Tuplanapautus otsikkoon (sama ajoituslogiikka kuin
    // apuikkunassa; napit ohitetaan).
    let lastTapAt = 0;
    header.addEventListener("click", (event) => {
      if (event.target && event.target.tagName === "BUTTON") return;
      const now = Date.now();
      if (now - lastTapAt < 350) { lastTapAt = 0; toggleSwap(); }
      else lastTapAt = now;
    });
    minBtn.addEventListener("click", () => {
      mini3dMinimized = !mini3dMinimized;
      saveMini3dPrefs();
      applyMini3dVisibility();
      if (!mini3dMinimized && mapWindow?.getState?.().swapped) { try { core.resize(); } catch { /* moottori ei vielä valmis */ } }
    });
    resetBtn.addEventListener("click", () => {
      mini3dLayout = { ...mini3dDefault };
      mini3dMinimized = false;
      panel.style.left = mini3dLayout.left + "px";
      panel.style.top = mini3dLayout.top + "px";
      applyMini3dSize();
      applyMini3dVisibility();
      saveMini3dPrefs();
    });
    const applySize = (next) => {
      // Koon muutos napeilla: käyttäjän valitsema leveys,
      // ilman rajausta (korjauskierros 4b — aiempi min 100 px /
      // max 40 % kumosi käyttäjän koonmuutoksen).
      mini3dLayout.width = Number.isFinite(next) ? Math.round(next) : mini3dLayout.width;
      mini3dLayout.height = Math.round(mini3dLayout.width * 9 / 16);
      applyMini3dSize();
      saveMini3dPrefs();
      if (mapWindow?.getState?.().swapped && !mini3dMinimized) { try { core.resize(); } catch { /* moottori ei vielä valmis */ } }
    };
    sizeMinus.addEventListener("click", () => applySize(mini3dLayout.width / 1.25));
    sizePlus.addEventListener("click", () => applySize(mini3dLayout.width * 1.25));
    // Raahaus otsikosta (ei napeista); käyttäjän vetoa ei
    // rajata lainkaan (korjauskierros 4b — "kirjaimellisesti"
    // vapaasti siirrettävä): ikkuna jää siihen minne käyttäjä
    // sen veti, myös osittain ruudun ulkopuolelle /
    // ylätunnisteen päälle. Aiempi näkyvän alueen rajaus
    // (zoom-bugi) poistettiin vedosta — palautus on
    // latausajan turva (karttapohjaRecoverPanelPosition).
    let drag = null;
    const onDragMove = (event) => {
      if (!drag) return;
      panel.style.left = Math.round(drag.left + (event.clientX - drag.x)) + "px";
      panel.style.top = Math.round(drag.top + (event.clientY - drag.y)) + "px";
    };
    const onDragEnd = () => {
      if (!drag) return;
      drag = null;
      mini3dLayout.left = parseInt(panel.style.left, 10);
      mini3dLayout.top = parseInt(panel.style.top, 10);
      saveMini3dPrefs();
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", onDragEnd);
      window.removeEventListener("pointercancel", onDragEnd);
    };
    header.addEventListener("pointerdown", (event) => {
      if (event.target && event.target.tagName === "BUTTON") return;
      event.preventDefault?.();
      drag = { x: event.clientX, y: event.clientY, left: parseInt(panel.style.left, 10) || 8, top: parseInt(panel.style.top, 10) || KARTTAPOHJA_PANEL_DEFAULT_TOP };
      window.addEventListener("pointermove", onDragMove);
      window.addEventListener("pointerup", onDragEnd);
      window.addEventListener("pointercancel", onDragEnd);
    });
    // Latausajan palautus (korjauskierros 4b): kokonaan ruudun
    // ulkopuolelle tallennettu 3D-mini palautetaan oletukseen;
    // osittain näkyvissä oleva jää siihen minne käyttäjä sen
    // jätti. (Kierros 4 pakotti topin HUD-lattian alle; Mika
    // korjasi kirjaimelliseksi 2026-12-24 09:17.)
    try {
      const recovered = karttapohjaRecoverPanelPosition(
        { left: mini3dLayout.left, top: mini3dLayout.top, width: mini3dLayout.width, height: mini3dLayout.height },
        karttapohjaVisibleRect(window),
        { left: mini3dDefault.left, top: mini3dDefault.top });
      mini3dLayout.left = recovered.left;
      mini3dLayout.top = recovered.top;
      panel.style.left = recovered.left + "px";
      panel.style.top = recovered.top + "px";
    } catch { /* ei palautusta ilman näkymää */ }
    // Latausajan ylikokopalautus (korjauskierros 6, kohta 6):
    // valtavaksi tallennettu 3D-mini palautetaan oletuskokoon
    // (sijainti palautui jo yllä). Kuten karttapaneelissa.
    try {
      const visible = karttapohjaVisibleRect(window);
      const panelH = mini3dLayout.height + 120; // otsikko + Koko-rivi
      if (karttapohjaPanelExceedsVisible({ width: mini3dLayout.width, height: panelH }, visible)) {
        mini3dLayout.width = mini3dDefault.width;
        mini3dLayout.height = mini3dDefault.height;
        applyMini3dSize();
        saveMini3dPrefs();
      }
    } catch { /* ei palautusta ilman näkymää */ }
    applyMini3dVisibility();
    return panel;
  }
  function applySwap3d(swapped) {
    if (!mini3dPanel || !canvas) return;
    if (swapped) {
      mini3dWrap.append(canvas);
      mini3dPanel.style.display = "";
      applyMini3dVisibility();
      if (!mini3dMinimized) { try { core.resize(); } catch { /* moottori ei vielä valmis */ } }
    } else {
      document.body.prepend(canvas);
      mini3dPanel.style.display = "none";
      try { core.resize(); } catch { /* moottori ei vielä valmis */ }
    }
  }
  function destroyMini3dPanel() {
    if (!mini3dPanel) return;
    // Canvas takaisin bodyyn ennen paneelin poistoa, ettei
    // 3D-näkymä katoa paneelin mukana.
    if (mini3dPanel.contains?.(canvas)) document.body.prepend(canvas);
    mini3dPanel.remove?.();
    mini3dPanel = null; mini3dWrap = null; mini3dBody = null; mini3dMinBtn = null;
  }
  // Nipistyszoom (2026-12-23, zoom-bugi): Facebookin selaimessa
  // position:fixed -elementit (#hud, #controls) ankkuroidaan
  // layout-näkymään, joten zoomatessa ne voivat työntyä näkyvän
  // alueen ulkopuolelle (keltaiset napit leikkautuivat oikeaan
  // reunaan, apuikkuna katosi). visualViewport kertoo näkyvän
  // alueen — kiinnitetään #hud/#controls siihen ja rajataan
  // 3D-mini näkyviin. Zoomaamattomana (offsetLeft 0, leveys =
  // innerWidth) sama kuin CSS.
  function applyVisibleViewportLayout() {
    const vv = karttapohjaVisibleRect(window);
    const hud = document.querySelector("#hud");
    if (hud) {
      hud.style.left = (vv.left + 10) + "px";
      hud.style.right = "auto";
      hud.style.width = Math.max(0, vv.width - 20) + "px";
    }
    const controls = document.querySelector("#controls");
    if (controls) {
      controls.style.left = vv.left + "px";
      controls.style.right = "auto";
      controls.style.width = vv.width + "px";
    }
    // Vetolaatikko (puhelinvalikot): kiinteä levy ankkuroidaan
    // layout-näkymään, joten zoomatessa se rajataan näkyvään
    // alueeseen kuten #hud/#controls — leveys näkyvästä
    // suorakulmiosta ja alareuna 136 layout-px näkyvän alueen
    // alareunan yläpuolelle (ohjainrivi 112 px + 12 px väli +
    // 12 px alareuna). Zoomaamattomana sama kuin CSS.
    const actions = document.querySelector("#actions");
    if (actions) {
      if (narrowLayout) {
        actions.style.left = vv.left + "px";
        actions.style.right = "auto";
        actions.style.width = vv.width + "px";
        const layoutH = Number.isFinite(window.innerHeight) ? window.innerHeight : vv.height;
        actions.style.bottom = Math.max(0, layoutH - vv.top - vv.height + 136) + "px";
      } else {
        actions.style.left = "";
        actions.style.right = "";
        actions.style.width = "";
        actions.style.bottom = "";
      }
    }
    // (Korjauskierros 4b: 3D-miniä ei rajata zoom/resize-muutoksissa
    // — sijainti on käyttäjän valinta; palautus on latausajan turva.)
    clampBoxesIntoView();
  }

  mapWindow = createSenatintoriKarttapohjaMap({
    host: document.body,
    world,
    getCamera: () => {
      const p = runtime.camera.position;
      const t = cameraLookPoint();
      // Vapaassa tilassa target on vain 100 m:n suuntapiste, ei kameran
      // ohjauspiste. 2D-apunäkymä saa siitä katselusuunnan.
      return {
        position: [p.x, p.y, p.z], target: [t.x, t.y, t.z],
        alpha: freeCameraTest ? runtime.camera.rotation.y : runtime.camera.alpha,
        beta: freeCameraTest ? Math.PI / 2 - runtime.camera.rotation.x : runtime.camera.beta,
        radius: freeCameraTest ? null : runtime.camera.radius,
      };
    },
    setCameraView,
    // Suuntima taikurista (vaihto 2026-12-23): taikurin looginen
    // paikka wiz.x/z — sama lähde kuin diag.wizard.
    getWizard: () => hideWizardsForGhostTest ? false : ({ x: wiz.x, z: wiz.z }),
    // Seikka-peli (2026-12-23): kristallit + ihmiset 2D-kartalle.
    getGame: () => peliMarkers(peli),
    // 2D-navigointi (2026-12-23): pitkä painallus = kävely
    // kohteeseen (vain kävellessä; kyydissä/tikkailla/ohjaamossa
    // kohde hylätään), veto = kameran kohteen siirto kartalla.
    onWalkTarget: (target) => setWalkTarget(wiz.mode === "walk" ? target : null),
    onMapPanTo: (x, z) => panCameraTo(x, z),
    // Vaihto lennosta: 2D-puoli vaihtuu apuikkunassa, 3D-puoli
    // tässä (canvas mini-ikkunaan / takaisin koko ruudulle).
    onSwapChange: (swapped) => applySwap3d(swapped),
    timeOfDay: {
      hour: dayNight.hour,
      onChange: ({ hour, auto }) => {
        dayNight.setHour(hour);
        dayNight.setAuto(auto);
        applyTimeOfDay();
      },
    },
  });
  mapWindow.element.addEventListener("pointerdown", () => {
    mapWindow.element.style.zIndex = "131";
    if (mini3dPanel) mini3dPanel.style.zIndex = "130";
  });
  // Tallennettu kellonaika (apuikkunan prefseistä) voittaa
  // oletuksen 12:00 — apuikkuna omistaa ajan, demo soveltaa sen.
  dayNight.setHour(mapWindow.getState().time.hour);
  dayNight.setAuto(mapWindow.getState().time.auto);
  applyTimeOfDay();
  // Kehityskierros 1: ladattu peli yötasolla (3, 6, 9, 12)
  // alkaa yöstä (klo 23) — yötaso voittaa tallennetun ajan.
  applyPeliNight();
  // Kehityskierros 1: ennätykset näkyviin aloitusnäkymässä.
  updateGameRecords();
  // 3D-mini-ikkuna valmiiksi; tallennettu vaihto (prefs.swapped)
  // asettaa 3D-puolen heti (2D-puoli on jo koko ruudulla).
  createMini3dPanel();
  applySwap3d(mapWindow.getState().swapped);
  // Nipistyszoom seuraa visualViewportia (ei window-resizea).
  window.visualViewport?.addEventListener?.("resize", applyVisibleViewportLayout);
  window.visualViewport?.addEventListener?.("scroll", applyVisibleViewportLayout);
  applyVisibleViewportLayout();
  // Ohjainlaatikot (2026-12-23, vaihe 2b): ryhmittely +
  // raahaus + sulkeminen + näkyvyys tilanteen mukaan.
  initControlBoxes();
  // Puhelinvalikot — yhdistelmäuudistus (2026-12-23): vetolaatikko
  // + tiivistetty paneeli kapealla näytöllä.
  initValikot();
  // Seikka-peli: tallenteesta ladattu peli ohi / voitettu -tila
  // näytetään heti (peite + nappi), ettei peli näytä jatkuvan.
  if (peli.phase === "over") onPeliEvent({ type: "gameOver", level: peli.level });
  else if (peli.phase === "won") onPeliEvent({ type: "won" });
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
    // Apuikkunan tila kerran (vaihto/kompassi/suuntima diagissa).
    const mapState = mapWindow?.getState?.();
    // Vertaa samaa loogista wiz-tilaa 2D-kartan merkkiin ja 3D-juureen.
    // Maailmanpaikka pakotetaan päivittymään ennen lukua, jotta diag
    // paljastaa myös mahdollisen parent-muunnoksen tai jumiutuneen juuren.
    let wizardRootAbsolutePosition = null;
    if (wizardRenderer?.root) {
      try {
        wizardRenderer.root.computeWorldMatrix?.(true);
        const p = wizardRenderer.root.getAbsolutePosition?.() ?? wizardRenderer.root.absolutePosition;
        if (p) wizardRootAbsolutePosition = {
          x: Math.round(p.x * 100) / 100,
          y: Math.round(p.y * 100) / 100,
          z: Math.round(p.z * 100) / 100,
        };
      } catch { /* diag ei saa pysäyttää pelisilmukkaa */ }
    }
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
      // Vaihto + kompassi + suuntima (2026-12-23): selaintarkistus
      // voi todeta vaihdon ja suuntiman numeroina.
      swapped: mapState?.swapped ?? false,
      compassDeg: mapState?.compassDeg ?? null,
      bearingDeg: mapState?.bearing?.degrees ?? null,
      bearingDistM: mapState?.bearing?.distanceM ?? null,
      bearingTarget: mapState?.bearing?.target ?? null,
      // Ohjainlaatikot (2026-12-23, vaihe 2b): näkyvät laatikot.
      boxes: karttapohjaBoxesVisible(Object.fromEntries(
        [...document.querySelectorAll("#actions button")].map((b) => [b.id, b.style.display]))),
      // Yksi komentopainike (2026-12-23 17:53): valikossa
      // näkyvät toiminnot — vain sillä hetkellä mahdolliset.
      actionMenu: karttapohjaActionMenuItems(Object.fromEntries(
        [...document.querySelectorAll("#actions button")].map((b) => [b.id, b.style.display]))),
      // Puhelinvalikot — yhdistelmäuudistus (2026-12-23):
      // vetolaatikko + tiivistetty paneeli + ruudukon sovitus.
      drawerOpen,
      panelExpanded,
      narrowLayout,
      // Seikka-peli (2026-12-23): taso, elämät, kristallit,
      // ihmiset — selaintarkistus voi todeta pelin tilan
      // numeroina (keräys, palautus, tason vaihto, voitto).
      game: {
        level: peli.level,
        lives: peli.lives,
        phase: peli.phase,
        delivered: peli.delivered,
        carried: peli.carried,
        total: peli.crystals.length,
        crystals: peli.crystals.map((c) => ({ id: c.id, state: c.state })),
        people: peli.people.map((p) => ({
          x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10,
          mode: p.mode || "wander",
          frozen: (p.frozenUntil || 0) > (peli.time || 0),
        })),
        // Kehityskierros 1: jäädytys, varoitus, korkeat
        // kristallit, yötaso, ennätykset, karusellin vauhti.
        night: peliIsNightLevel(peli.level),
        freeze: peliFreezeStatus(peli),
        warning: peli.warning,
        warningDist: peli.warningDist,
        highCrystals: peli.highCrystals.map((c) => ({ id: c.id, state: c.state, reachable: c.reachable })),
        hookCollected: peli.hookCollected,
        carouselProgress: peliProgress(peli),
        records: peli.records,
      },
      drawerGrid: karttapohjaGridLayout({
        width: window.innerWidth,
        height: window.innerHeight,
        buttonCount: [...document.querySelectorAll("#actions .ctrl-box-body button")]
          .filter((b) => b.style.display !== "none").length,
      }),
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
      // Taikuri (pelattava hahmo): paikka, tila ja nousumahdollisuus.
      // root on juuren MAAILMAN paikka (kyydissä ratikan penkki,
      // kävellessä wiz.x/z) — erottaa juuren jumiutumisen
      // loogisen paikan jäätymisestä (2026-12-18).
      wizard: wizardRenderer ? {
        // Avainkentät ensin (korjauskierros 3, kohta k):
        // ?diag=wizard näyttää olion ylhäältä alkaen, ja
        // tarkistaja näki vain ensimmäisen ruudullisen — stepError,
        // freeze, hookY/loadY olivat 40-avaimen olion pohjalla.
        x: Math.round(wiz.x * 100) / 100,
        z: Math.round(wiz.z * 100) / 100,
        // 2D-kartta lukee saman wiz.x/z:n getWizard-kutsun kautta.
        rootPosition: wizardRenderer?.root?.position ? {
          x: Math.round(wizardRenderer.root.position.x * 100) / 100,
          y: Math.round(wizardRenderer.root.position.y * 100) / 100,
          z: Math.round(wizardRenderer.root.position.z * 100) / 100,
        } : null,
        rootAbsolutePosition: wizardRootAbsolutePosition,
        walkDiagnostics: lastWalkDiagnostics,
        y: Math.round((wiz.mode === "cab" ? CRANE_CAB.floorY : (wiz.y ?? groundYAt(wiz.x, wiz.z))) * 100) / 100,
        mode: wiz.mode,
        character,
        // Kameran etäisyys (korjauskierros 5, kohta 5): asetus on
        // 9 m, mutta tarkistaja mittasi 4–6 m — kenttä on tässä
        // avainkenttien joukossa, jotta se on todennettavissa
        // ilman camera-olion etsimistä (se on yhä myös siellä).
        cameraRadius: Math.round(runtime.camera.radius * 100) / 100,
        stepError: wizardStepError,
        stepErrorCount: wizardStepErrorCount,
        freeze: peliFreezeStatus(peli),
        // Loitsun vaihe (2026-12-23 korjauskierros, kohta H):
        // kipinä näkyy vain osoitusvaiheessa (spellT 0,4–1,0 s),
        // joten tarkistus voi ajoittaa kuvan tämän kentän mukaan.
        // Jäähtyminen (korjauskierros 2): spellT on null loitsun
        // ulkopuolella, joten ?diag=wizard ei näyttänyt loitsun
        // tilaa lainkaan — freeze on aina luettavissa.
        spellT: wiz.action?.kind === "spell" ? Math.round(wiz.action.t * 100) / 100 : null,
        // Koukku: plokin korkeus + kuorman korkeus (rajat +
        // maailmanpaikka alempana).
        hookY: Math.round(craneHookY * 100) / 100,
        loadY: Math.round(hookLoadY(craneHookY) * 100) / 100,
        boardable: boardableTram()?.tram.tramId ?? null,
        climbable: climbableLadder(),
        cabEnterable: cabEnterable(),

        yaw: Math.round(wiz.yaw * 100) / 100,
        rootEnabled: wizardRenderer?.root?.isEnabled?.() ?? null,
        rootVisible: wizardRenderer?.root?.isVisible ?? null,
        rootParent: wizardRenderer?.root?.parent?.name ?? null,
        visibleMeshCount: wizardRenderer?.wizardMeshes?.filter(({ mesh }) => mesh?.isEnabled?.() !== false && mesh?.isVisible !== false).length ?? null,
        mapMarkerPosition: { x: Math.round(wiz.x * 100) / 100, z: Math.round(wiz.z * 100) / 100 },
        action30: wiz.action?.kind || null,
        airborne: !!wiz.airborne,
        spells: spellsCast,
        emotes: emotesUsed,
        onPlatform: !!wiz.onPlatform,
        inCab: !!wiz.inCab,
        tramKey: wiz.tramKey,
        seat: wiz.seat,
        follow: followWizard,
        pov: povMode,
        meshes: wizardRenderer.wizardMeshes.length,
        root: (() => { const p = wizardRenderer.root.position; return [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, Math.round(p.z * 100) / 100]; })(),
        // 2D-navigointi (2026-12-23): kävelykohde tai null.
        walkTarget: walkTarget ? { ...walkTarget } : null,
        // Vaihto + kompassi + suuntima myös wizard-diagissa
        // (2026-12-23, selaintarkistus): ?diag=wizard palauttaa
        // vain tämän olion, joten kentät puuttuivat siitä vaikka
        // ne olivat diag-olion ylätasolla (mapState).
        swapped: mapState?.swapped ?? false,
        compassDeg: mapState?.compassDeg ?? null,
        bearingDeg: mapState?.bearing?.degrees ?? null,
        bearingDistM: mapState?.bearing?.distanceM ?? null,
        bearingTarget: mapState?.bearing?.target ?? null,
        // Nosturin kääntö: kulma asteina (0 = puomi itään) + onko
        // ohjaamo takaisin tasanteelle päin (ulosmeno sallittu).
        slewDeg: Math.round(wrapAngle(craneSlew) * 180 / Math.PI),
        craneAligned: isCraneAligned(craneSlew),
        craneTopMeshes: craneTopMeshes.length,
        hookMinY: CRANE_HOOK.hookMinY,
        hookMaxY: CRANE_HOOK.hookMaxY,
        hookWorld: craneTopPointAt([CRANE_HOOK.trolleyX + craneTrolleyOffsetM, craneHookY, CRANE_HOOK.trolleyZ], craneSlew).map((v) => Math.round(v * 100) / 100),
        trolleyOffsetM: craneTrolleyOffsetM,
        stickLeftDeg: Math.round(craneSlewInput * CAB_STICK_MAX_TILT_RAD * 180 / Math.PI),
        stickRightDeg: Math.round(craneHookInput * CAB_STICK_MAX_TILT_RAD * 180 / Math.PI),
        // Korjauskierros 6, kohta 1: 3.0:n meshit/näkyvyys/sijainti
        // diagissa — selaintarkistus 2026-12-24: 3.0 ei näkynyt
        // 3D:ssä, vaikka V1 näkyi; kenttä kertoo ovatko meshit
        // olemassa mutta piilossa vai puuttuvatko ne kokonaan.
        // Olion lopussa, jotta avainkentät pysyvät ensin
        // (korjauskierros 3, kohta k: 2600 merkin ikkuna).
        wizard30: wizardRenderer30 ? {
          meshes: wizardRenderer30.wizardMeshes.length,
          rootEnabled: wizardRenderer30.root.isEnabled(),
          hatEnabled: wizardRenderer30.hatRoot.isEnabled(),
          root: wizardRenderer30.root.position
            ? {
              x: Math.round(wizardRenderer30.root.position.x * 100) / 100,
              y: Math.round(wizardRenderer30.root.position.y * 100) / 100,
              z: Math.round(wizardRenderer30.root.position.z * 100) / 100,
            }
            : null,
        } : null,
      } : null,
      // Kamera (2026-12-18): nousun kameran vianmääritys — puhdas
      // ajotarkistus näytti, että kamera jää yleisnäkymään vaikka
      // juuri liikkuu ratikan mukana ja seuranta on päällä. Nämä
      // arvot kertovat, onko säde 1,6 m vai yleisnäkymän ~165 m,
      // seuraako kohde juurta ja kääntyykö alpha ratikan mukana.
      // (2026-12-23: yhdistetty vanhan camera-avaimen kanssa —
      // diagissa oli kaksi camera-avainta, joista bundlessa
      // jälkimmäinen varjosti ensimmäisen ja position katosi.)
      camera: freeCameraTest ? {
        position: [Math.round(runtime.camera.position.x * 100) / 100, Math.round(runtime.camera.position.y * 100) / 100, Math.round(runtime.camera.position.z * 100) / 100],
        alpha: Math.round(runtime.camera.rotation.y * 100) / 100,
        beta: Math.round((Math.PI / 2 - runtime.camera.rotation.x) * 100) / 100,
        radius: null,
        target: (() => { const t = cameraLookPoint(); return [Math.round(t.x * 100) / 100, Math.round(t.y * 100) / 100, Math.round(t.z * 100) / 100]; })(),
        lowerRadiusLimit: null,
        upperRadiusLimit: null,
      } : {
        position: [Math.round(runtime.camera.position.x * 100) / 100, Math.round(runtime.camera.position.y * 100) / 100, Math.round(runtime.camera.position.z * 100) / 100],
        alpha: Math.round(runtime.camera.alpha * 100) / 100,
        beta: Math.round(runtime.camera.beta * 100) / 100,
        radius: Math.round(runtime.camera.radius * 100) / 100,
        target: [Math.round(runtime.camera.target.x * 100) / 100, Math.round(runtime.camera.target.y * 100) / 100, Math.round(runtime.camera.target.z * 100) / 100],
        lowerRadiusLimit: runtime.camera.lowerRadiusLimit,
        upperRadiusLimit: runtime.camera.upperRadiusLimit,
      },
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
      window.removeEventListener("keydown", onWizardKeyDown);
      window.removeEventListener("keyup", onWizardKeyUp);
      window.removeEventListener("pointermove", onWizardJoyMove);
      window.removeEventListener("pointerup", onWizardJoyEnd);
      window.removeEventListener("pointercancel", onWizardJoyEnd);
      window.removeEventListener("pointermove", onBoxDragMove);
      window.removeEventListener("pointerup", onBoxDragEnd);
      window.removeEventListener("pointercancel", onBoxDragEnd);
      window.visualViewport?.removeEventListener?.("resize", applyVisibleViewportLayout);
      window.visualViewport?.removeEventListener?.("scroll", applyVisibleViewportLayout);
      wizardRenderer?.root.dispose?.();
      roadster?.dispose?.();
      for (const mesh of craneTopMeshes) mesh.dispose?.();
      craneTop?.dispose?.();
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
      canvas.removeEventListener?.("pointerdown", onPovPointerDown);
      canvas.removeEventListener?.("pointermove", onPovPointerMove);
      canvas.removeEventListener?.("pointerup", onPovPointerUp);
      canvas.removeEventListener?.("pointercancel", onPovPointerUp);
      destroyMini3dPanel();
      mapWindow?.destroy();
      runtime?.dispose();
    },
  });

  backendDetails = `Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason ? ` · WebGPU-varasyy: ${core.fallbackReason}` : ""}`;
  setCameraTo(framing.camera.position, framing.camera.target);
  // Taikurin seuranta on oletuksena päällä: kamera taikurin luo
  // (9 m), ei yleiskatsaukseen.
  if (followWizard && wizardRenderer && !freeCameraTest) {
    runtime.camera.target = new Babylon.Vector3(wiz.x, wiz.y + 1.1, wiz.z);
    runtime.camera.alpha = ROADSTER_START.yaw - Math.PI / 2;
    runtime.camera.beta = 1.12;
    runtime.camera.radius = 14;
    cameraFollowTargetRadius = 14;
  }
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
      const [fn, argStr] = diagParam.split(":");
      const readDiag = () => {
        try {
        const diag = typeof window.AstralKarttapohjaDiag === "function"
          ? window.AstralKarttapohjaDiag()
          : null;
        if (!diag) return { diagnosticError: "AstralKarttapohjaDiag ei ole käytettävissä" };
        if (fn === "meshesNear" && typeof diag.meshesNear === "function") {
          const [x, z, r] = (argStr || "").split(",").map(Number);
          return diag.meshesNear(x, z, r);
        } else if (fn === "pickAt" && typeof diag.pickAt === "function") {
          const [px, py] = (argStr || "").split(",").map(Number);
          return diag.pickAt(px, py);
        } else if (fn === "trams") {
          return diag.trams;
        } else if (fn === "all") {
          return diag;
        } else if (fn === "wizard") {
          return diag.wizard;
        } else {
          return { help: "diag: meshesNear:x,z,r | pickAt:px,py | trams | all | wizard" };
        }
        } catch (error) {
          return { diagnosticError: String(error?.stack || error) };
        }
      };
      const pre = document.createElement("pre");
      pre.id = "astral-diag-output";
      // Diag auki (2026-12-23 korjauskierros, kohta I): kapealla
      // näytöllä 80vh peitti kartan/3D-minin kokonaan — avattu
      // diag on enintään 45vh korkea ja mahtuu leveyteen, jotta
      // kartta näkyy sen alla. Leveällä vanha käytös (80vh).
      pre.style.cssText = "position:fixed;left:8px;top:60px;z-index:9999;background:#fff;color:#000;font-size:12px;max-height:" + (narrowLayout === true ? "45vh" : "80vh") + ";max-width:calc(100vw - 16px);overflow:auto;padding:8px;margin:0;";
      document.body.appendChild(pre);
      pre.textContent = JSON.stringify(readDiag(), null, 2);
      // Tiivistettävä diag (2026-12-23, selaintarkistus):
      // ?diag=wizard peitti 2D-apuikkunan kokonaan, joten karttaa
      // ei voinut käyttää diag päällä. Kapealla näytöllä diag
      // alkaa tiivistettynä (vain 44 px nappi vasemmassa
      // yläkulmassa, apuikkunan yläpuolella); napautus avaa ja
      // sulkee tulosteen. Leveällä näytöllä vanha käytös (auki).
      // Teksti päivittyy yhä 500 ms välein myös tiivistettynä,
      // joten selaintarkistus voi lukea sen sivulta milloin vain.
      const diagToggle = document.createElement("button");
      diagToggle.type = "button";
      diagToggle.id = "astral-diag-toggle";
      diagToggle.setAttribute("aria-label", "Näytä tai piilota diag-tuloste");
      diagToggle.style.cssText = "position:fixed;left:8px;top:8px;z-index:9999;min-width:44px;min-height:44px;padding:0 10px;border:1px solid #000;background:#fff;color:#000;font:700 14px system-ui;cursor:pointer;";
      let diagCollapsed = narrowLayout === true;
      const applyDiagCollapsed = () => {
        pre.style.display = diagCollapsed ? "none" : "";
        diagToggle.textContent = diagCollapsed ? "diag ▸" : "diag ▾";
      };
      diagToggle.addEventListener("click", () => { diagCollapsed = !diagCollapsed; applyDiagCollapsed(); });
      document.body.appendChild(diagToggle);
      applyDiagCollapsed();
      // Tilat (wizard/trams/all) päivittyvät — aiemmin <pre> kirjoitettiin
      // kerran sivun latauksessa, joten se näytti aina lähtötilaa
      // (x 20, z 46, walk) myös kyydissä (selaintarkistus 2026-12-18).
      // Kertakyselyt (meshesNear/pickAt) eivät päivity.
      if (fn === "wizard" || fn === "trams" || fn === "all") {
        setInterval(() => { pre.textContent = JSON.stringify(readDiag(), null, 2); }, 500);
      }
    }
  } catch { /* debug-tuloste vain; virhe ei saa kaataa sivua */ }
  // Oletuskävely torin pääosaan (Mika 2026-12-24): latauksessa
  // taikuri lähtee itse kävelemään karusellille (pelin
  // palautuspiste, torin pääosa) — joystick/WASD peruuttaa
  // kävelyn heti (liikehaara). Jos reittiä ei ole (kohde seinän
  // sisällä / taikuri nosturissa), setWalkTarget palauttaa
  // null eikä kävellä.
  setWalkTarget(null);
  if (wizardRenderer) { const seat = roadster.seatPosition(); wizardRenderer.root.position = new Babylon.Vector3(seat.x, seat.y, seat.z); }
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  errorBox.textContent = `Karttapohjan käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Testi ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
