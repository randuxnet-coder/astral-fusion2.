/**
 * Taikurin Babylon-renderöinti — jaettu pelattavan esikatselun
 * (main-taikuri-demo.mjs) ja Senaatintorin kartan
 * (main-karttapohja-demo.mjs) välillä.
 *
 * Malli tulee Astralin omista mallimoduuleista (magician + D16ZB +
 * D16W + hattu + pupu). Renderöinti: ovaali -> pallo (skaala +
 * kvaternio pisteistä), 2 pisteen viiva -> sylinteri, monipisteviiva
 * -> putki; hattu kiinteäksi renkaiden säteistä (mallin hattu on
 * viivapiirros, ohut putki näyttäisi lankakehikolta).
 *
 * Babylon-nimiavaruus annetaan parametrina, jotta node-testit voivat
 * käyttää tynkää. material on demosovelluskohtainen funktio
 * (color) => Babylon-materiaali (värien välimuisti).
 */
import {
  buildWizard,
  hatOnHeadOffset,
  hatSolids,
  sphereFrame,
  lineFrame,
  quaternionFromYTo,
} from "./taikuri-logic01.mjs";

function buildPartMeshes(Babylon, scene, parts, prefix, material, parent) {
  const meshes = [];
  parts.forEach((part, i) => {
    let mesh;
    let kind;
    if (part.shape === "sphere" || part.points.length >= 12) {
      kind = "sphere";
      mesh = Babylon.MeshBuilder.CreateSphere(prefix + i, { diameter: 1, segments: 10 }, scene);
      const f = sphereFrame(part.points);
      mesh.scaling = new Babylon.Vector3(f.radii[0] * 2, f.radii[1] * 2, f.radii[2] * 2);
      mesh.rotationQuaternion = new Babylon.Quaternion(...f.quat);
      mesh.position = new Babylon.Vector3(...f.center);
    } else if (part.points.length === 2) {
      kind = "line2";
      const f = lineFrame(part.points);
      mesh = Babylon.MeshBuilder.CreateCylinder(prefix + i, { height: f.length, diameter: (part.width || 0.012) * 2, tessellation: 8 }, scene);
      mesh.rotationQuaternion = new Babylon.Quaternion(...quaternionFromYTo(f.dir));
      mesh.position = new Babylon.Vector3(...f.mid);
    } else {
      kind = "tube";
      mesh = Babylon.MeshBuilder.CreateTube(prefix + i, {
        path: part.points.map((p) => new Babylon.Vector3(...p)),
        radius: (part.width || 0.008) / 2,
        tessellation: 6,
      }, scene);
    }
    mesh.material = material(part.color);
    mesh.parent = parent;
    meshes.push({ mesh, part, kind });
  });
  return meshes;
}

function syncPartMeshes(Babylon, meshes, live) {
  meshes.forEach(({ mesh, kind }, i) => {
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
    // Putket (ketju, säteet, viikset) ovat staattisia vartalon suhteen.
  });
}

/**
 * Litteä 5-sakarainen tähti suoraan kolmioista (VertexData-viuhka):
 * MeshBuilder.CreatePolygon tarvitsee earcut-kirjaston, joka ei ole
 * paketissa — se kaatoi koko sivun käynnistyksen (2026-12-23).
 * Tähti on XY-tasossa, etupuoli +Z (hatun eteenpäin).
 */
function buildStarMesh(Babylon, scene, name, outerR, innerR, parent) {
  const positions = [0, 0, 0];
  const indices = [];
  const normals = [0, 0, 1];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    positions.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    normals.push(0, 0, 1);
    indices.push(0, 1 + i, 1 + ((i + 1) % 10));
  }
  const vd = new Babylon.VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  const star = new Babylon.Mesh(name, scene);
  vd.applyToMesh(star);
  star.parent = parent;
  return star;
}

/**
 * Rakentaa taikurin meshejä sceneen. Palauttaa renderöijän:
 * { root, hatRoot, rabbitRoot, wizard, hat, rabbit, wizardMeshes,
 *   rabbitMeshes, hatOffset, fingerStart, hatExtras, sync(live) }.
 * sync(live) synkkaa pallo- ja viivameshejä posetetusta mallista
 * (live = cloneParts(wizard) + D16V.pose + uudelleen johdetut sormet).
 * options.hatRing (Taikuri 3.0): hatun tähtirengas — kultainen
 * rengas + sininen tähti hatun päällä, kultareuna lierin ympärillä
 * ja kultainen nauha (referenssimalli "UUSI TAIKURI", 2026-12-23).
 */
export function createWizardRenderer(Babylon, scene, model, material, partsOverride, options = {}) {
  const built = buildWizard(model);
  // partsOverride (esim. Taikuri 3.0:n osat): sama hattu/pupu, eri
  // vartalo-osat. fingerStart lasketaan annetuista osista, joten
  // 118-osainen 3.0 toimii samalla renderöijällä.
  const wizard = partsOverride || built.wizard;
  const { hat, rabbit } = built;
  // Sormien alku nimellä, ei pituusaritmetiikalla: 3.0:n lisäosat
  // (parta, olkapoletit, sauvan koristeet) ovat sormien JÄLKEEN,
  // joten wizard.length - 30 antoi 76 — väärän indeksin, joka
  // korvasi parran sormella joka ruutu (2026-12-23).
  const fingerStart = wizard.findIndex((p) => / · D16W$/.test(p.name || ""));
  const fingerStartSafe = fingerStart >= 0
    ? fingerStart
    : wizard.length - model.D16W.fingers(wizard).length;
  const hatOffset = hatOnHeadOffset(wizard, hat);

  const root = new Babylon.TransformNode("wizard", scene);
  const hatRoot = new Babylon.TransformNode("hat", scene);
  hatRoot.parent = root;
  hatRoot.position = new Babylon.Vector3(...hatOffset);
  const rabbitRoot = new Babylon.TransformNode("rabbit", scene);
  rabbitRoot.setEnabled(false);

  const wizardMeshes = buildPartMeshes(Babylon, scene, wizard, "w-", material, root);
  const hatExtras = [];
  hatSolids(hat).forEach((s, i) => {
    const mesh = Babylon.MeshBuilder.CreateCylinder("hs-" + i, { height: s.height, diameter: s.radius * 2, tessellation: 24 }, scene);
    // 3.0: nauha (i 2) kultainen, kuten referenssimallin tähtinauha.
    mesh.material = material(options.hatRing && i === 2 ? "#e7bd6b" : s.color);
    mesh.position = new Babylon.Vector3(...s.center);
    mesh.parent = hatRoot;
  });
  if (options.hatRing) {
    // Kultainen rengas pystyssä kruunun päällä (kruunun yläreuna
    // y 0,32 — rengas y 0,32–0,52), sininen tähti sen keskellä.
    const ring = Babylon.MeshBuilder.CreateTorus("hat-ring", { diameter: 0.20, thickness: 0.018, tessellation: 32 }, scene);
    ring.material = material("#e7bd6b");
    ring.position = new Babylon.Vector3(0, 0.42, 0);
    ring.parent = hatRoot;
    ring.isPickable = false;
    const star = buildStarMesh(Babylon, scene, "hat-star", 0.07, 0.03, hatRoot);
    star.material = material("#4fa3e8");
    star.position = new Babylon.Vector3(0, 0.42, 0);
    star.isPickable = false;
    // Kultareuna lierin ympärillä (lierin halkaisija 0,46, y 0,06).
    const brimEdge = Babylon.MeshBuilder.CreateTorus("hat-brim-edge", { diameter: 0.46, thickness: 0.01, tessellation: 48 }, scene);
    brimEdge.material = material("#e7bd6b");
    brimEdge.position = new Babylon.Vector3(0, 0.06, 0);
    brimEdge.rotation.x = Math.PI / 2; // torus XY-tasosta XZ-tasoon
    brimEdge.parent = hatRoot;
    brimEdge.isPickable = false;
    hatExtras.push(ring, star, brimEdge);
  }
  const rabbitMeshes = buildPartMeshes(Babylon, scene, rabbit, "r-", material, rabbitRoot);

  return {
    root,
    hatRoot,
    rabbitRoot,
    wizard,
    hat,
    rabbit,
    wizardMeshes,
    rabbitMeshes,
    hatOffset,
    fingerStart: fingerStartSafe,
    hatExtras,
    sync(live) {
      syncPartMeshes(Babylon, wizardMeshes, live);
      // Hattu seuraa poseerattua päätä, ei vain rakentamishetken
      // lepoasentoa. Kumarrus ja muut pään liikkeet päivittyvät
      // jokaisella renderöintisynkronoinnilla.
      const posedHatOffset = hatOnHeadOffset(live, hat);
      hatRoot.position = new Babylon.Vector3(...posedHatOffset);
    },
  };
}
