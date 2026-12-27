/**
 * Enkeli — yksi kartalla liikkuva pelihahmo.
 * Proseduraalinen Babylon-malli: vaalea asu, sädekehä ja liikkuvat siivet.
 * Liiketila ja maailmakoordinaatit tulevat yhteisestä pelaajatilasta.
 */
export function createAngelRenderer(B, scene) {
  const root = new B.TransformNode("angel-root", scene);
  const haloRoot = new B.TransformNode("angel-halo-root", scene);
  haloRoot.parent = root;
  haloRoot.position.set(0, 2.02, 0);

  const mat = (name, color, emissive = null) => {
    const m = new B.StandardMaterial(name, scene);
    m.diffuseColor = B.Color3.FromHexString(color);
    m.specularColor = new B.Color3(0.18, 0.18, 0.18);
    if (emissive) m.emissiveColor = B.Color3.FromHexString(emissive);
    return m;
  };
  const robe = mat("angel-robe-mat", "#e8edf2");
  const robeShade = mat("angel-robe-shade-mat", "#b9c9d8");
  const skin = mat("angel-skin-mat", "#d9b99c");
  const gold = mat("angel-gold-mat", "#e8bd62", "#70501d");
  const wingMat = mat("angel-wing-mat", "#f7f8fb", "#343b48");
  const featherShade = mat("angel-feather-shade-mat", "#d9e3ed");
  const dark = mat("angel-eye-mat", "#29313a");

  const meshes = [];
  const sphere = (name, parent, material, pos, scale) => {
    const m = B.MeshBuilder.CreateSphere(name, { diameter: 1, segments: 12 }, scene);
    m.parent = parent; m.material = material;
    m.position.set(...pos); m.scaling.set(...scale);
    m.isPickable = false; meshes.push(m); return m;
  };
  const cylinder = (name, parent, material, pos, height, top, bottom, rotation = null) => {
    const m = B.MeshBuilder.CreateCylinder(name, { height, diameterTop: top, diameterBottom: bottom, tessellation: 16 }, scene);
    m.parent = parent; m.material = material; m.position.set(...pos);
    if (rotation) m.rotation.set(...rotation);
    m.isPickable = false; meshes.push(m); return m;
  };

  // Suuntaa käsivarren paikallisen -Y-akselin tarkasti kohti ohjauspyörän otetta.
  const aimArmAt = (arm, from, to) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz) || 1;
    const x = dx / length, y = dy / length, z = dz / length;
    let qx = -z, qy = 0, qz = x, qw = 1 - y;
    const qLength = Math.hypot(qx, qy, qz, qw) || 1;
    arm.rotation.set(0, 0, 0);
    arm.rotationQuaternion = new B.Quaternion(qx / qLength, qy / qLength, qz / qLength, qw / qLength);
  };

  // Viitta/asu, vartalo ja pää.
  cylinder("angel-robe-skirt", root, robe, [0, 0.62, 0], 1.18, 0.34, 0.72);
  cylinder("angel-torso", root, robeShade, [0, 1.25, 0], 0.62, 0.46, 0.36);
  cylinder("angel-gold-belt", root, gold, [0, 0.99, 0], 0.09, 0.43, 0.43);
  sphere("angel-neck", root, skin, [0, 1.57, 0.01], [0.18, 0.18, 0.18]);
  sphere("angel-head", root, skin, [0, 1.73, 0.02], [0.32, 0.38, 0.3]);
  sphere("angel-hair", root, robeShade, [0, 1.89, -0.035], [0.33, 0.19, 0.31]);
  sphere("angel-left-eye", root, dark, [-0.085, 1.75, 0.164], [0.035, 0.045, 0.025]);
  sphere("angel-right-eye", root, dark, [0.085, 1.75, 0.164], [0.035, 0.045, 0.025]);
  const halo = B.MeshBuilder.CreateTorus("angel-halo", { diameter: 0.48, thickness: 0.055, tessellation: 32 }, scene);
  halo.parent = haloRoot; halo.material = gold; halo.rotation.x = Math.PI / 2;
  halo.isPickable = false; meshes.push(halo);

  // Hartiat ja käsivarret.
  const leftArm = new B.TransformNode("angel-left-arm", scene);
  leftArm.parent = root; leftArm.position.set(-0.3, 1.31, 0);
  const rightArm = new B.TransformNode("angel-right-arm", scene);
  rightArm.parent = root; rightArm.position.set(0.3, 1.31, 0);
  cylinder("angel-left-sleeve", leftArm, robeShade, [0, -0.28, 0], 0.60, 0.17, 0.13);
  cylinder("angel-right-sleeve", rightArm, robeShade, [0, -0.28, 0], 0.60, 0.17, 0.13);
  sphere("angel-left-hand", leftArm, skin, [0, -0.59, 0.02], [0.12, 0.13, 0.12]);
  sphere("angel-right-hand", rightArm, skin, [0, -0.59, 0.02], [0.12, 0.13, 0.12]);

  // Jalat.
  const leftLeg = new B.TransformNode("angel-left-leg", scene);
  leftLeg.parent = root; leftLeg.position.set(-0.15, 0.24, 0);
  const rightLeg = new B.TransformNode("angel-right-leg", scene);
  rightLeg.parent = root; rightLeg.position.set(0.15, 0.24, 0);
  cylinder("angel-left-leg-mesh", leftLeg, robeShade, [0, -0.12, 0], 0.4, 0.15, 0.17);
  cylinder("angel-right-leg-mesh", rightLeg, robeShade, [0, -0.12, 0], 0.4, 0.15, 0.17);
  sphere("angel-left-foot", leftLeg, gold, [0, -0.32, 0.07], [0.17, 0.1, 0.25]);
  sphere("angel-right-foot", rightLeg, gold, [0, -0.32, 0.07], [0.17, 0.1, 0.25]);

  // Siivet omissa nivelissään; useat höyhenet tekevät siluetista luettavan.
  const leftWing = new B.TransformNode("angel-left-wing", scene);
  leftWing.parent = root; leftWing.position.set(-0.27, 1.38, -0.12);
  const rightWing = new B.TransformNode("angel-right-wing", scene);
  rightWing.parent = root; rightWing.position.set(0.27, 1.38, -0.12);
  for (const [side, wing] of [[-1, leftWing], [1, rightWing]]) {
    sphere(`angel-wing-${side}-base`, wing, wingMat, [side * 0.38, 0.02, 0], [0.88, 0.16, 0.38]);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      sphere(`angel-wing-${side}-feather-${i}`, wing, i % 2 ? featherShade : wingMat,
        [side * (0.25 + t * 0.7), -0.025 - t * 0.06, -0.12 - t * 0.23],
        [0.34 - t * 0.08, 0.085, 0.16]);
    }
  }

  const update = ({ moving = false, walkPhase = 0, walkAmp = 0, mode = "walk" } = {}) => {
    const driving = mode === "drive";
    const seated = driving || mode === "ride" || mode === "cab";
    const climbing = mode === "climb";
    const gait = mode === "walk" && moving ? Math.sin(walkPhase) * 0.38 * walkAmp : 0;

    // Kaikki kulkuneuvot käyttävät samaa istuma-asentoa; kuljettajan
    // ja nosturin kuljettajan käsille asetetaan omat hallintapisteet.
    leftLeg.position.y = seated ? 0.78 : 0.24;
    rightLeg.position.y = seated ? 0.78 : 0.24;
    leftLeg.position.z = seated ? -0.12 : 0;
    rightLeg.position.z = seated ? -0.12 : 0;
    leftLeg.rotation.x = seated ? -0.72 : (climbing ? -0.25 + 0.45 * Math.sin(walkPhase) : gait);
    rightLeg.rotation.x = seated ? -0.72 : (climbing ? -0.25 - 0.45 * Math.sin(walkPhase) : -gait);

    leftArm.rotationQuaternion = null;
    rightArm.rotationQuaternion = null;
    leftArm.rotation.set(0, 0, -0.2);
    rightArm.rotation.set(0, 0, 0.2);
    leftArm.rotation.x = -gait * 0.45;
    rightArm.rotation.x = gait * 0.45;

    if (driving) {
      // Ranteet osuvat auton ohjauspyörän vasempaan ja oikeaan reunaan.
      aimArmAt(leftArm, [-0.3, 1.31, 0], [-0.18, 1.12, 0.52]);
      aimArmAt(rightArm, [0.3, 1.31, 0], [0.18, 1.12, 0.52]);
    } else if (mode === "cab") {
      // Nosturin ohjaussauvat ovat istuimen edessä; molemmat kädet
      // jäävät sauvoille myös ohjaamon kääntyessä.
      aimArmAt(leftArm, [-0.3, 1.31, 0], [-0.22, 1.04, 0.44]);
      aimArmAt(rightArm, [0.3, 1.31, 0], [0.22, 1.04, 0.44]);
    } else if (mode === "ride") {
      // Ratikassa kädet lepäävät sylissä, jalat ovat koukussa.
      aimArmAt(leftArm, [-0.3, 1.31, 0], [-0.16, 0.98, 0.18]);
      aimArmAt(rightArm, [0.3, 1.31, 0], [0.16, 0.98, 0.18]);
    } else if (climbing) {
      const reach = Math.sin(walkPhase);
      aimArmAt(leftArm, [-0.3, 1.31, 0], [-0.38, 1.72 + 0.12 * reach, 0.18]);
      aimArmAt(rightArm, [0.3, 1.31, 0], [0.38, 1.72 - 0.12 * reach, 0.18]);
    }

    if (driving || mode === "cab" || mode === "ride" || climbing) {
      // Siivet taitetaan, etteivät ne leikkaa istuinta, ovea tai ohjaamon runkoa.
      leftWing.rotation.z = -0.2; rightWing.rotation.z = 0.2;
      leftWing.rotation.x = 0.04; rightWing.rotation.x = 0.04;
      root.rotation.x = 0;
    } else if (mode === "fly") {
      const flap = Math.sin(Date.now() / 1000 * 8) * 0.48;
      leftWing.rotation.z = -0.45 - flap;
      rightWing.rotation.z = 0.45 + flap;
      leftWing.rotation.x = -0.12; rightWing.rotation.x = -0.12;
      leftLeg.rotation.x = -0.3; rightLeg.rotation.x = -0.3;
      leftArm.rotation.x = -0.4; rightArm.rotation.x = -0.4;
      root.rotation.x = 0.06;
    } else {
      leftWing.rotation.z = -0.08; rightWing.rotation.z = 0.08;
      leftWing.rotation.x = 0; rightWing.rotation.x = 0;
      root.rotation.x = 0;
    }
  };

  return {
    root, hatRoot: haloRoot, haloRoot,
    wizardMeshes: meshes.map(mesh => ({ mesh })),
    update, sync() {},
    dispose() { root.dispose(false, true); },
  };
}
