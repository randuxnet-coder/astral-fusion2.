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
 * Rakentaa taikurin meshejä sceneen. Palauttaa renderöijän:
 * { root, hatRoot, rabbitRoot, wizard, hat, rabbit, wizardMeshes,
 *   rabbitMeshes, hatOffset, fingerStart, sync(live) }.
 * sync(live) synkkaa pallo- ja viivameshejä posetetusta mallista
 * (live = cloneParts(wizard) + D16V.pose + uudelleen johdetut sormet).
 */
export function createWizardRenderer(Babylon, scene, model, material, partsOverride) {
  const built = buildWizard(model);
  // partsOverride (esim. Taikuri 3.0:n osat): sama hattu/pupu, eri
  // vartalo-osat. fingerStart lasketaan annetuista osista, joten
  // 106-osainen 3.0 toimii samalla renderöijällä.
  const wizard = partsOverride || built.wizard;
  const { hat, rabbit } = built;
  const fingerStart = wizard.length - model.D16W.fingers(wizard).length;
  const hatOffset = hatOnHeadOffset(wizard, hat);

  const root = new Babylon.TransformNode("wizard", scene);
  const hatRoot = new Babylon.TransformNode("hat", scene);
  hatRoot.parent = root;
  hatRoot.position = new Babylon.Vector3(...hatOffset);
  const rabbitRoot = new Babylon.TransformNode("rabbit", scene);
  rabbitRoot.setEnabled(false);

  const wizardMeshes = buildPartMeshes(Babylon, scene, wizard, "w-", material, root);
  hatSolids(hat).forEach((s, i) => {
    const mesh = Babylon.MeshBuilder.CreateCylinder("hs-" + i, { height: s.height, diameter: s.radius * 2, tessellation: 24 }, scene);
    mesh.material = material(s.color);
    mesh.position = new Babylon.Vector3(...s.center);
    mesh.parent = hatRoot;
  });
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
    fingerStart,
    sync(live) {
      syncPartMeshes(Babylon, wizardMeshes, live);
    },
  };
}
