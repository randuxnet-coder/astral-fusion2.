/**
 * Viikatemies — itsenäinen pelihahmo.
 *
 * Tämä moduuli ei tuo eikä käytä Taikuri-malleja, luurankoa,
 * poseja tai animaatioita. Pelimaailman sijainti tulee yhteisestä
 * pelaajatilan liikeaskelmesta; tämän moduulin vastuu on Viikatemiehen
 * oma liikefysiikka sekä oma Babylon-malli ja hahmoanimaatio.
 */

export const REAPER_ID = "viikatemies";
export const REAPER_ACTIONS = Object.freeze({
  scythe: 1.6,
  hoodRat: 2.0,
});
export const REAPER_WALK_SPEED_M_S = 2.2;
export const REAPER_RUN_SPEED_M_S = 4.4;

/**
 * Päivittää Viikatemiehen maailmasijainnin. resolveMove on
 * kentän yhteinen törmäysratkaisin; se ei sisällä hahmomallia.
 */
export function stepReaperCharacter(state, input, dt, options = {}) {
  const d = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const moveX = Math.max(-1, Math.min(1, Number(input?.move?.x) || 0));
  const moveZ = Math.max(-1, Math.min(1, Number(input?.move?.z) || 0));
  const magnitude = Math.min(1, Math.hypot(moveX, moveZ));
  const length = Math.hypot(moveX, moveZ) || 1;
  const nx = moveX / length;
  const nz = moveZ / length;
  const mode = input?.mode === "fly" ? "fly" : "walk";
  const speed = (mode === "fly" ? 7.5 : (input?.run ? REAPER_RUN_SPEED_M_S : REAPER_WALK_SPEED_M_S)) * magnitude;
  const fromX = Number(state?.x) || 0;
  const fromZ = Number(state?.z) || 0;
  let x = fromX;
  let z = fromZ;
  if (magnitude > 0.015 && d > 0) {
    const proposedX = fromX + nx * speed * d;
    const proposedZ = fromZ + nz * speed * d;
    const resolved = typeof options.resolveMove === "function"
      ? options.resolveMove(fromX, fromZ, proposedX, proposedZ, mode, Number(state?.y) || 0.06)
      : { x: proposedX, z: proposedZ };
    if (resolved && Number.isFinite(resolved.x) && Number.isFinite(resolved.z)) {
      x = resolved.x;
      z = resolved.z;
    }
  }
  const travelled = Math.hypot(x - fromX, z - fromZ);
  const moving = travelled > 1e-5;
  const walkPhase = (Number(state?.walkPhase) || 0) + travelled / 0.6 * Math.PI;
  const oldAmp = Number(state?.walkAmp) || 0;
  const targetAmp = moving ? magnitude : 0;
  const walkAmp = oldAmp + (targetAmp - oldAmp) * Math.min(1, d * 8);
  const groundY = typeof options.groundYAt === "function"
    ? options.groundYAt(x, z)
    : (Number(state?.y) || 0.06);
  const vertical = Math.max(-1, Math.min(1, Number(input?.vertical) || 0));
  let flightTakeoff = null;
  let y = groundY;
  if (mode === "fly") {
    const takeoff = state?.flightTakeoff;
    if (takeoff && Number.isFinite(Number(takeoff.targetY))) {
      const duration = Math.max(0.2, Number(takeoff.duration) || 1.8);
      const elapsed = Math.min(duration, Math.max(0, Number(takeoff.elapsed) || 0) + d);
      const progress = elapsed / duration;
      const eased = progress * progress * (3 - 2 * progress);
      const fromY = Number.isFinite(Number(takeoff.fromY)) ? Number(takeoff.fromY) : groundY;
      const targetY = Number(takeoff.targetY);
      y = Math.max(groundY + 0.1, Math.min(40, fromY + (targetY - fromY) * eased + vertical * 4 * d));
      if (elapsed < duration) flightTakeoff = { ...takeoff, elapsed };
      else y = Math.max(groundY + 2.5, y);
    } else {
      y = Math.max(groundY + 2.5, Math.min(40, (Number(state?.y) || groundY + 3.5) + vertical * 4 * d));
    }
  }
  let action = state?.action || null;
  if (!action && input?.action && REAPER_ACTIONS[input.action]) {
    action = { kind: input.action, t: 0 };
  } else if (action) {
    const t = (Number(action.t) || 0) + d;
    action = t >= REAPER_ACTIONS[action.kind] ? null : { ...action, t };
  }
  return {
    ...state,
    x, z, y,
    flightTakeoff,
    yaw: moving ? Math.atan2(nx, nz) : (Number(state?.yaw) || 0),
    moving, walkPhase, walkAmp: mode === "fly" ? 0 : walkAmp,
    action,
    airborne: mode === "fly",
    mode,
  };
}

function makeMat(B, scene, name, color, options = {}) {
  const m = new B.StandardMaterial(name, scene);
  m.diffuseColor = B.Color3.FromHexString(color);
  m.specularColor = new B.Color3(0.12, 0.12, 0.12);
  m.specularPower = 24;
  if (options.emissive) m.emissiveColor = B.Color3.FromHexString(options.emissive);
  if (options.alpha !== undefined) m.alpha = options.alpha;
  return m;
}

function addMesh(B, scene, root, name, shape, material, position, scaling, rotation = null) {
  const mesh = shape();
  mesh.name = name;
  mesh.parent = root;
  mesh.material = material;
  mesh.position.set(...position);
  mesh.scaling.set(...scaling);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.isPickable = false;
  return mesh;
}

/** Rakentaa Viikatemiehen täysin oman, proseduraalisen pelimallin. */
export function createReaperRenderer(B, scene) {
  const root = new B.TransformNode("viikatemies-root", scene);
  const hoodRoot = new B.TransformNode("viikatemies-hood", scene);
  hoodRoot.parent = root;
  hoodRoot.position.set(0, 1.58, 0);
  const skullRoot = new B.TransformNode("viikatemies-skull", scene);
  skullRoot.parent = root;
  skullRoot.position.set(0, 1.58, 0);
  const ratRoot = new B.TransformNode("viikatemies-rat", scene);
  ratRoot.parent = root;
  ratRoot.setEnabled(false);
  const scytheRoot = new B.TransformNode("viikatemies-scythe", scene);
  scytheRoot.parent = root;
  scytheRoot.position.set(0.25, 1.05, -0.22);
  scytheRoot.rotation.z = -0.48;

  const robe = makeMat(B, scene, "reaper-robe-mat", "#171b24");
  const robeShade = makeMat(B, scene, "reaper-robe-shade-mat", "#292d39");
  const bone = makeMat(B, scene, "reaper-bone-mat", "#d9d3bd");
  const socket = makeMat(B, scene, "reaper-socket-mat", "#090b10");
  const metal = makeMat(B, scene, "reaper-scythe-metal-mat", "#aebbc4", { emissive: "#202b35" });
  const wood = makeMat(B, scene, "reaper-scythe-wood-mat", "#49372a");
  const ratFur = makeMat(B, scene, "reaper-rat-fur-mat", "#78665b");
  const ratPink = makeMat(B, scene, "reaper-rat-pink-mat", "#ad7778");
  const ratEye = makeMat(B, scene, "reaper-rat-eye-mat", "#171014");

  const meshes = [];
  const cylinder = (name, parent, material, pos, height, top, bottom, rotation = null) => {
    const m = B.MeshBuilder.CreateCylinder(name, { height, diameterTop: top, diameterBottom: bottom, tessellation: 16 }, scene);
    m.parent = parent; m.material = material; m.position.set(...pos);
    if (rotation) m.rotation.set(...rotation);
    m.isPickable = false; meshes.push(m); return m;
  };
  const sphere = (name, parent, material, pos, scale) => {
    const m = B.MeshBuilder.CreateSphere(name, { diameter: 1, segments: 12 }, scene);
    m.parent = parent; m.material = material; m.position.set(...pos); m.scaling.set(...scale);
    m.isPickable = false; meshes.push(m); return m;
  };

  // Kaapu: leveä helma ja erillinen hartiaosa.
  cylinder("reaper-robe-skirt", root, robe, [0, 0.58, 0], 1.16, 0.34, 0.82);
  cylinder("reaper-shoulders", root, robeShade, [0, 1.22, 0], 0.48, 0.58, 0.36);
  sphere("reaper-hood-shell", hoodRoot, robe, [0, 0.02, -0.08], [0.43, 0.49, 0.39]);
  sphere("reaper-skull", skullRoot, bone, [0, -0.035, 0.205], [0.29, 0.34, 0.19]);
  sphere("reaper-left-eye-socket", skullRoot, socket, [-0.105, 0.025, 0.365], [0.09, 0.12, 0.045]);
  sphere("reaper-right-eye-socket", skullRoot, socket, [0.105, 0.025, 0.365], [0.09, 0.12, 0.045]);
  sphere("reaper-nose", skullRoot, socket, [0, -0.095, 0.38], [0.045, 0.06, 0.025]);
  cylinder("reaper-jaw", skullRoot, bone, [0, -0.19, 0.22], 0.09, 0.18, 0.2);
  for (let i = 0; i < 4; i++) {
    cylinder("reaper-tooth-" + i, skullRoot, bone, [-0.075 + i * 0.05, -0.19, 0.337], 0.055, 0.025, 0.025);
  }

  // Erilliset raajojen nivelet: kevyt ja vakaa proseduraalinen rig.
  const leftArm = new B.TransformNode("reaper-left-arm-pivot", scene);
  leftArm.parent = root; leftArm.position.set(-0.31, 1.28, 0);
  const rightArm = new B.TransformNode("reaper-right-arm-pivot", scene);
  rightArm.parent = root; rightArm.position.set(0.31, 1.28, 0);
  cylinder("reaper-left-sleeve", leftArm, robeShade, [0, -0.25, 0], 0.58, 0.19, 0.14, [0, 0, -0.22]);
  cylinder("reaper-right-sleeve", rightArm, robeShade, [0, -0.25, 0], 0.58, 0.19, 0.14, [0, 0, 0.22]);
  sphere("reaper-left-hand", leftArm, bone, [0, -0.55, 0.03], [0.11, 0.13, 0.1]);
  sphere("reaper-right-hand", rightArm, bone, [0, -0.55, 0.03], [0.11, 0.13, 0.1]);
  const leftLeg = new B.TransformNode("reaper-left-leg-pivot", scene);
  leftLeg.parent = root; leftLeg.position.set(-0.16, 0.22, 0);
  const rightLeg = new B.TransformNode("reaper-right-leg-pivot", scene);
  rightLeg.parent = root; rightLeg.position.set(0.16, 0.22, 0);
  cylinder("reaper-left-leg", leftLeg, robe, [0, -0.1, 0], 0.36, 0.18, 0.16);
  cylinder("reaper-right-leg", rightLeg, robe, [0, -0.1, 0], 0.36, 0.18, 0.16);
  sphere("reaper-left-boot", leftLeg, socket, [0, -0.28, 0.09], [0.18, 0.1, 0.28]);
  sphere("reaper-right-boot", rightLeg, socket, [0, -0.28, 0.09], [0.18, 0.1, 0.28]);

  // Viikate on näkyvästi selässä oletusasennossa. Terä on oma kevyt mesh.
  cylinder("reaper-scythe-handle", scytheRoot, wood, [0, 0.08, 0], 1.12, 0.035, 0.035, [0, 0, -0.12]);
  const blade = new B.Mesh("reaper-scythe-blade", scene);
  const vd = new B.VertexData();
  vd.positions = [0,0,0, 0.08,0.18,0, 0.22,0.37,0, 0.39,0.49,0, 0.32,0.26,0, 0.21,0.08,0, 0.08,-0.02,0];
  vd.indices = [0,1,6, 1,2,6, 2,3,4, 2,4,5, 2,5,6];
  vd.normals = [0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1];
  vd.applyToMesh(blade);
  blade.parent = scytheRoot; blade.material = metal;
  blade.position.set(0, 0.61, 0); blade.rotation.y = Math.PI / 2;
  blade.isPickable = false; meshes.push(blade);

  // Rotta: oma mesh-ryhmä, ei pupun mallia tai osia.
  sphere("reaper-rat-body", ratRoot, ratFur, [0, 0.08, 0], [0.26, 0.16, 0.38]);
  sphere("reaper-rat-head", ratRoot, ratFur, [0, 0.15, 0.28], [0.2, 0.17, 0.2]);
  sphere("reaper-rat-ear-left", ratRoot, ratPink, [-0.12, 0.29, 0.3], [0.07, 0.12, 0.045]);
  sphere("reaper-rat-ear-right", ratRoot, ratPink, [0.12, 0.29, 0.3], [0.07, 0.12, 0.045]);
  sphere("reaper-rat-eye-left", ratRoot, ratEye, [-0.09, 0.18, 0.43], [0.025, 0.03, 0.025]);
  sphere("reaper-rat-eye-right", ratRoot, ratEye, [0.09, 0.18, 0.43], [0.025, 0.03, 0.025]);
  const tail = B.MeshBuilder.CreateTube("reaper-rat-tail", {
    path: [new B.Vector3(0, 0.06, -0.25), new B.Vector3(0.04, 0.02, -0.43), new B.Vector3(0.12, 0.04, -0.58)],
    radius: 0.018, tessellation: 6,
  }, scene);
  tail.parent = ratRoot; tail.material = ratPink; tail.isPickable = false; meshes.push(tail);
  ratRoot.position.set(0.43, 0.98, 0.15);
  ratRoot.scaling.set(0, 0, 0);

  const aimArmAt = (arm, from, to) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz) || 1;
    const x = dx / length, y = dy / length, z = dz / length;
    let qx = -z, qy = 0, qz = x, qw = 1 - y;
    const qLength = Math.hypot(qx, qy, qz, qw) || 1;
    arm.rotation.set(0, 0, 0);
    arm.rotationQuaternion = new B.Quaternion(qx / qLength, qy / qLength, qz / qLength, qw / qLength);
  };

  const update = ({ moving = false, walkPhase = 0, walkAmp = 0, mode = "walk", action = null } = {}) => {
    const driving = mode === "drive";
    const operatingCrane = mode === "cab";
    const seated = mode === "passenger" || driving || mode === "ride" || operatingCrane;
    const climbing = mode === "climb";
    const gait = moving ? Math.sin(walkPhase) * 0.42 * walkAmp : 0;
    root.scaling.set(1, seated ? 0.82 : 1, 1);
    leftLeg.position.y = seated ? 0.76 : 0.22;
    rightLeg.position.y = seated ? 0.76 : 0.22;
    leftLeg.position.z = seated ? -0.12 : 0;
    rightLeg.position.z = seated ? -0.12 : 0;
    leftLeg.rotation.x = seated ? -0.82 : (climbing ? -0.25 + 0.45 * Math.sin(walkPhase) : gait);
    rightLeg.rotation.x = seated ? -0.82 : (climbing ? -0.25 - 0.45 * Math.sin(walkPhase) : -gait);
    leftArm.rotationQuaternion = null;
    rightArm.rotationQuaternion = null;
    leftArm.rotation.x = seated ? -0.28 : -gait * 0.5;
    rightArm.rotation.x = seated ? -0.28 : gait * 0.5;
    leftArm.rotation.z = seated ? -0.08 : 0;
    rightArm.rotation.z = seated ? 0.08 : 0;

    if (driving) {
      aimArmAt(leftArm, [-0.31, 1.28, 0], [-0.18, 1.1, 0.5]);
      aimArmAt(rightArm, [0.31, 1.28, 0], [0.18, 1.1, 0.5]);
    } else if (operatingCrane) {
      aimArmAt(leftArm, [-0.31, 1.28, 0], [-0.22, 1.02, 0.42]);
      aimArmAt(rightArm, [0.31, 1.28, 0], [0.22, 1.02, 0.42]);
    } else if (climbing) {
      const reach = Math.sin(walkPhase);
      aimArmAt(leftArm, [-0.31, 1.28, 0], [-0.38, 1.7 + 0.12 * reach, 0.16]);
      aimArmAt(rightArm, [0.31, 1.28, 0], [0.38, 1.7 - 0.12 * reach, 0.16]);
    }

    let hoodTilt = 0;
    let hoodReveal = 0;
    let ratScale = 0;
    let scytheSwing = 0;
    if (action?.kind === "hoodRat") {
      const t = Math.max(0, Math.min(1, action.t / REAPER_ACTIONS.hoodRat));
      hoodReveal = Math.sin(Math.PI * Math.min(1, t * 1.15));
      hoodTilt = -0.95 * hoodReveal;
      ratScale = Math.max(0, Math.min(1, (t - 0.18) / 0.2)) * (t > 0.82 ? Math.max(0, (1 - t) / 0.18) : 1);
    } else if (action?.kind === "scythe") {
      const t = Math.max(0, Math.min(1, action.t / REAPER_ACTIONS.scythe));
      scytheSwing = Math.sin(Math.PI * t);
    }
    hoodRoot.rotation.x = hoodTilt;
    hoodRoot.position.set(0, 1.58 - 0.08 * hoodReveal, -0.2 * hoodReveal);
    ratRoot.setEnabled(ratScale > 0.001);
    ratRoot.scaling.set(ratScale, ratScale, ratScale);
    // Viikate irtoaa selästä käteen ja palaa samaa hallittua rataa.
    scytheRoot.position.set(0.25 - 0.28 * scytheSwing, 1.05 - 0.18 * scytheSwing, -0.22 + 0.5 * scytheSwing);
    scytheRoot.rotation.set(-0.75 * scytheSwing, 0, -0.48 + 1.1 * scytheSwing);
    if (action?.kind === "scythe") {
      rightArm.rotation.x = -1.05 * scytheSwing;
      rightArm.rotation.z = -0.35 * scytheSwing;
    }
  };

  return {
    root,
    hatRoot: hoodRoot,
    hoodRoot,
    ratRoot,
    scytheRoot,
    wizardMeshes: meshes.map(mesh => ({ mesh })),
    update,
    sync() {},
    dispose() { root.dispose(false, true); },
  };
}
