// Builds the editable snake rig as a real skinned triangle mesh for the shared runtime.
import { buildSnakeRig } from "./snake-rig.mjs";

const SPHERE = (() => {
  const vertices = [], normals = [], triangles = [];
  const lat = 12, lon = 16;
  for (let y = 0; y <= lat; y++) {
    const a = y * Math.PI / lat;
    for (let x = 0; x <= lon; x++) {
      const b = x * Math.PI * 2 / lon;
      const n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      vertices.push(n); normals.push(n.slice());
    }
  }
  for (let y = 0; y < lat; y++) for (let x = 0; x < lon; x++) {
    const i = y * (lon + 1) + x, j = i + lon + 1;
    triangles.push([i, j, i + 1], [i + 1, j, j + 1]);
  }
  return { vertices, normals, triangles };
})();
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const qFromEuler = ([x = 0, y = 0, z = 0]) => {
  const sx = Math.sin(x / 2), cx = Math.cos(x / 2), sy = Math.sin(y / 2), cy = Math.cos(y / 2), sz = Math.sin(z / 2), cz = Math.cos(z / 2);
  const q = [
    sx * cy * cz - cx * sy * sz,
    cx * sy * cz + sx * cy * sz,
    cx * cy * sz - sx * sy * cz,
    cx * cy * cz + sx * sy * sz
  ];
  const n = Math.hypot(...q) || 1;
  return q.map(v => v / n);
};
const multiply4 = (a, b) => {
  const out = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
};
const matrixFromTR = (position, q) => {
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    1 - (yy + zz), xy + wz, xz - wy, 0,
    xy - wz, 1 - (xx + zz), yz + wx, 0,
    xz + wy, yz - wx, 1 - (xx + yy), 0,
    position[0], position[1], position[2], 1
  ];
};
const inverseRigid = m => {
  const r00=m[0],r01=m[4],r02=m[8],r10=m[1],r11=m[5],r12=m[9],r20=m[2],r21=m[6],r22=m[10],x=m[12],y=m[13],z=m[14];
  return [r00,r01,r02,0,r10,r11,r12,0,r20,r21,r22,0,
    -(r00*x+r10*y+r20*z),-(r01*x+r11*y+r21*z),-(r02*x+r12*y+r22*z),1];
};
const transformPoint = (m, p) => [
  m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],
  m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],
  m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]
];
const transformNormal = (m, n, scale) => {
  const v = [n[0]/scale[0], n[1]/scale[1], n[2]/scale[2]];
  const out = [m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]];
  const length = Math.hypot(...out) || 1;
  return out.map(value => value / length);
};
const hexRgb = hex => {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || "");
  return match ? [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16) / 255) : [.25, .6, .35];
};
const sampleBones = (tick, mode) => buildSnakeRig({ tick, mode });

function buildRigAndMesh() {
  const bones = sampleBones(0, "idle"), byId = new Map(), joints = [], meshParts = [], materialMap = new Map();
  for (const bone of bones) {
    const parentWorld = bone.parent ? byId.get(bone.parent)?.world : null;
    if (bone.parent && !parentWorld) throw new TypeError("snake-rig-parent-order-invalid:" + bone.name);
    const rotation = qFromEuler(bone.transform.rotation || [0, 0, 0]);
    const local = matrixFromTR(bone.transform.position || [0, 0, 0], rotation);
    const world = parentWorld ? multiply4(parentWorld, local) : local;
    byId.set(bone.name, { world, rotation, bone });
    if (bone.shape === "none") continue;
    const scale = bone.transform.scale;
    if (!finite3(scale) || scale.some(value => value <= 0)) throw new TypeError("snake-bone-scale-invalid:" + bone.name);
    const vertices = SPHERE.vertices.map(point => transformPoint(world, point.map((value, i) => value * scale[i])));
    const normals = SPHERE.normals.map(normal => transformNormal(world, normal, scale));
    const jointId = bone.name;
    meshParts.push({
      id: "snake-mesh-" + bone.name, materialId: bone.color,
      vertices, normals, triangles: SPHERE.triangles.map(triangle => triangle.slice()),
      skinWeights: vertices.map(() => [{ jointId, weight: 1 }])
    });
    if (!materialMap.has(bone.color)) materialMap.set(bone.color, { id: bone.color, baseColor: hexRgb({
      snake: "#398c58", "snake-light": "#70b978", "snake-head": "#438e5b",
      "snake-eye": "#20272a", "snake-white": "#ffffff", "snake-tongue": "#dc6475"
    }[bone.color]) });
  }
  for (const bone of bones) {
    const state = byId.get(bone.name);
    joints.push({
      id: bone.name, parent: bone.parent || null,
      bindPosition: (bone.transform.position || [0, 0, 0]).slice(),
      bindRotation: state.rotation.slice(), bindScale: [1, 1, 1],
      inverseBindMatrix: inverseRigid(state.world)
    });
  }
  return { joints, meshParts, materials: [...materialMap.values()] };
}

function buildClips(jointOrder) {
  const clips = [];
  for (const mode of ["idle", "slither", "alert", "tunnel"]) {
    const keyframes = [];
    for (const tick of [0, 15, 30, 45, 60, 75, 90, 105, 120]) {
      const bones = sampleBones(tick, mode), byId = new Map(bones.map(bone => [bone.name, bone]));
      const translations = [], rotations = [];
      for (const id of jointOrder) {
        const bone = byId.get(id);
        if (!bone) throw new TypeError("snake-animation-joint-missing:" + id);
        translations.push(...bone.transform.position.map(value => +value.toFixed(6)));
        rotations.push(...qFromEuler(bone.transform.rotation).map(value => +value.toFixed(7)));
      }
      keyframes.push({ tick, timeSeconds: tick / 60, translations, rotations });
    }
    clips.push({
      id: "snake-" + mode, kind: mode === "slither" || mode === "idle" ? "locomotion" : "action",
      durationTicks: 120, interpolation: "linear", jointOrder: jointOrder.slice(), keyframes
    });
  }
  return clips;
}

export function buildSnakeSharedCharacterPacket() {
  const { joints, meshParts, materials } = buildRigAndMesh();
  const packet = {
    schema: "astral.character.shared.v1", characterId: "astral-snake",
    modelId: "astral-snake-01", version: 1,
    rig: { joints }, meshParts, materials,
    animationClips: buildClips(joints.map(joint => joint.id))
  };
  return packet;
}
