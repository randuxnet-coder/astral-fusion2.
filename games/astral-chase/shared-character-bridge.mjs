// Shared, lossless storage contract for Liitutaulu and Astral Chase.
// This module validates and transports native editable strokes. It deliberately
// does not flatten them into game-only ellipsoids or discard rig/material data.
export const CHARACTER_LIBRARY = Object.freeze({
  rabbit: Object.freeze({ key: "astral.character.library.rabbit.v1", idPrefix: "astral-rabbit-01:" }),
  fox: Object.freeze({ key: "astral.character.library.fox.v1", idPrefix: "astral-fox-01:" }),
  snake: Object.freeze({ key: "astral.character.library.snake.v1", idPrefix: "astral-snake-01:" })
});

const MAX_PACKET_BYTES = 1_500_000;
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const clone = value => JSON.parse(JSON.stringify(value));

export function characterKey(character) {
  const definition = CHARACTER_LIBRARY[character];
  if (!definition) throw new TypeError("unknown-character");
  return definition.key;
}

export function validateCharacterPacket(packet, character) {
  const definition = CHARACTER_LIBRARY[character];
  const errors = [];
  if (!definition) return { ok: false, errors: ["unknown-character"], parts: 0 };
  if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
    return { ok: false, errors: ["packet-not-object"], parts: 0 };
  }
  if (packet.schema !== definition.key) errors.push("schema-mismatch");
  if (!Array.isArray(packet.strokes)) errors.push("strokes-not-array");
  const strokes = Array.isArray(packet.strokes) ? packet.strokes : [];
  if (strokes.length < 1 || strokes.length > 120) errors.push("part-count");
  const sourceIds = new Set();
  for (let index = 0; index < strokes.length; index += 1) {
    const part = strokes[index];
    if (!part || typeof part !== "object") { errors.push(`part-${index}-invalid`); continue; }
    const sourceId = part.sourceCharacterId || part.sourceId;
    if (typeof sourceId !== "string" || !sourceId.startsWith(definition.idPrefix)) {
      errors.push(`part-${index}-source-id`);
    } else if (sourceIds.has(sourceId)) {
      errors.push(`part-${index}-duplicate-source-id`);
    } else sourceIds.add(sourceId);
    if (typeof part.jointName !== "string" || !part.jointName.trim()) errors.push(`part-${index}-joint`);
    if (part.parentJoint != null && typeof part.parentJoint !== "string") errors.push(`part-${index}-parent-joint`);
    if (typeof part.material !== "string" || !part.material) errors.push(`part-${index}-material`);
    if (!Array.isArray(part.points) || part.points.length < 3 ||
        part.points.some(point => !Array.isArray(point) || point.length !== 3 ||
          point.some(value => !Number.isFinite(value)))) errors.push(`part-${index}-points`);
    if (!Array.isArray(part.edges) || part.edges.length < 3 ||
        part.edges.some(edge => !Array.isArray(edge) || edge.length !== 2 ||
          edge.some(value => !Number.isInteger(value) || value < 0 || value >= (part.points?.length || 0)))) {
      errors.push(`part-${index}-edges`);
    }
  }
  const bytes = (() => { try { return new TextEncoder().encode(JSON.stringify(packet)).byteLength; } catch { return Infinity; } })();
  if (bytes > MAX_PACKET_BYTES) errors.push("packet-too-large");
  return {
    ok: errors.length === 0,
    errors,
    parts: strokes.length,
    sourceIds: sourceIds.size,
    bytes
  };
}

export function parseCharacterPacket(raw, character) {
  if (typeof raw !== "string" || !raw) return { ok: false, packet: null, errors: ["empty-storage"] };
  let packet;
  try { packet = JSON.parse(raw); }
  catch { return { ok: false, packet: null, errors: ["invalid-json"] }; }
  const validation = validateCharacterPacket(packet, character);
  return { ...validation, packet: validation.ok ? clone(packet) : null };
}

export function readCharacterPacket(storage, character) {
  if (!storage || typeof storage.getItem !== "function") return { ok: false, packet: null, errors: ["storage-unavailable"] };
  try { return parseCharacterPacket(storage.getItem(characterKey(character)), character); }
  catch { return { ok: false, packet: null, errors: ["storage-read-failed"] }; }
}

const recoveryKey = character => `${characterKey(character)}.recovery.v1`;
const pendingKey = character => `${characterKey(character)}.pending.v1`;

export function writeCharacterPacket(storage, character, packet) {
  if (!storage || typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function" || typeof storage.removeItem !== "function") {
    return { ok: false, errors: ["storage-unavailable"] };
  }
  const key = characterKey(character);
  const next = clone(packet);
  next.schema = key;
  next.updated = new Date().toISOString();
  const validation = validateCharacterPacket(next, character);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  let before = null;
  try {
    before = storage.getItem(key);
    // K04W pattern: establish a recovery point before changing the live model.
    const recovery = { schema: "astral.character.recovery.v1", character,
      exists: before !== null, raw: before, savedAt: new Date().toISOString() };
    storage.setItem(recoveryKey(character), JSON.stringify(recovery));
    storage.setItem(pendingKey(character), JSON.stringify(next));
    storage.setItem(key, JSON.stringify(next));
    const verified = readCharacterPacket(storage, character);
    if (!verified.ok || JSON.stringify(verified.packet.strokes) !== JSON.stringify(next.strokes)) {
      throw new Error("write-verification-failed");
    }
    storage.removeItem(pendingKey(character));
    return { ok: true, key, packet: next, parts: validation.parts,
      bytes: validation.bytes, recovery: true, verified: true };
  } catch (error) {
    // Restore the exact previous bytes if any part of the transaction failed.
    try {
      if (before === null) storage.removeItem(key);
      else storage.setItem(key, before);
      storage.removeItem(pendingKey(character));
    } catch { /* retain recovery record for manual repair */ }
    return { ok: false, errors: [error?.message || "storage-write-failed"] };
  }
}

export function restoreCharacterPacket(storage, character) {
  if (!storage || typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function" || typeof storage.removeItem !== "function") {
    return { ok: false, errors: ["storage-unavailable"] };
  }
  try {
    const raw = storage.getItem(recoveryKey(character));
    if (!raw) return { ok: false, errors: ["no-recovery-point"] };
    const recovery = JSON.parse(raw);
    if (recovery?.schema !== "astral.character.recovery.v1" ||
        recovery.character !== character ||
        (recovery.exists && typeof recovery.raw !== "string")) {
      return { ok: false, errors: ["invalid-recovery-point"] };
    }
    const current = storage.getItem(characterKey(character));
    if (recovery.exists) {
      const previous = parseCharacterPacket(recovery.raw, character);
      if (!previous.ok) return { ok: false, errors: ["recovery-packet-invalid", ...previous.errors] };
    }
    // Swap current and recovery bytes so a mistaken restore can be reversed.
    storage.setItem(recoveryKey(character), JSON.stringify({
      schema: "astral.character.recovery.v1", character,
      exists: current !== null, raw: current, savedAt: new Date().toISOString()
    }));
    if (recovery.exists) storage.setItem(characterKey(character), recovery.raw);
    else storage.removeItem(characterKey(character));
    storage.removeItem(pendingKey(character));
    return { ok: true, restored: recovery.exists, packet: readCharacterPacket(storage, character) };
  } catch {
    return { ok: false, errors: ["recovery-failed"] };
  }
}

export function cloneCharacterPacket(packet, character) {
  const validation = validateCharacterPacket(packet, character);
  if (!validation.ok) return { ok: false, errors: validation.errors, packet: null };
  return { ok: true, packet: clone(packet), parts: validation.parts };
}


const GAME_BONE = Object.freeze({
  pelvis: "sacrum", torso: "thoracic-spine", chest: "thoracic-spine",
  neck: "cervical-spine", head: "skull-base", muzzle: "skull-base", nose: "skull-base",
  eye_left: "skull-base", eye_right: "skull-base", eye_glint_left: "skull-base", eye_glint_right: "skull-base",
  ear_left: "ear-base-L", ear_right: "ear-base-R",
  shoulder_left: "scapula-L", shoulder_right: "scapula-R",
  upper_arm_left: "humerus-L", upper_arm_right: "humerus-R",
  elbow_left: "radius-ulna-L", elbow_right: "radius-ulna-R",
  forearm_left: "radius-ulna-L", forearm_right: "radius-ulna-R",
  front_paw_left: "metacarpal-L", front_paw_right: "metacarpal-R",
  hip_left: "femur-L", hip_right: "femur-R",
  thigh_left: "femur-L", thigh_right: "femur-R",
  knee_left: "tibia-fibula-L", knee_right: "tibia-fibula-R",
  shin_left: "tibia-fibula-L", shin_right: "tibia-fibula-R",
  hind_paw_left: "metatarsal-hind-L", hind_paw_right: "metatarsal-hind-R",
  tail: "tail-tip"
});

function eigenSymmetric3(matrix) {
  const a = matrix.map(row => row.slice());
  const v = [[1,0,0],[0,1,0],[0,0,1]];
  for (let iteration = 0; iteration < 32; iteration += 1) {
    let p = 0, q = 1, largest = Math.abs(a[0][1]);
    for (const [i,j] of [[0,2],[1,2]]) {
      if (Math.abs(a[i][j]) > largest) { p=i; q=j; largest=Math.abs(a[i][j]); }
    }
    if (largest < 1e-12) break;
    const angle = .5 * Math.atan2(2*a[p][q], a[q][q]-a[p][p]);
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const app = cosine*cosine*a[p][p] - 2*sine*cosine*a[p][q] + sine*sine*a[q][q];
    const aqq = sine*sine*a[p][p] + 2*sine*cosine*a[p][q] + cosine*cosine*a[q][q];
    for (let k=0;k<3;k+=1) {
      if (k!==p && k!==q) {
        const akp=a[k][p], akq=a[k][q];
        a[k][p]=a[p][k]=cosine*akp-sine*akq;
        a[k][q]=a[q][k]=sine*akp+cosine*akq;
      }
      const vkp=v[k][p], vkq=v[k][q];
      v[k][p]=cosine*vkp-sine*vkq;
      v[k][q]=sine*vkp+cosine*vkq;
    }
    a[p][p]=app; a[q][q]=aqq; a[p][q]=a[q][p]=0;
  }
  return [0,1,2].map(index => ({
    value: Math.max(0,a[index][index]),
    vector: [v[0][index],v[1][index],v[2][index]]
  })).sort((left,right)=>right.value-left.value);
}

function fitEllipsoid(points) {
  const center=[0,1,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);
  const covariance=[[0,0,0],[0,0,0],[0,0,0]];
  for (const point of points) {
    const d=point.map((value,axis)=>value-center[axis]);
    for(let row=0;row<3;row+=1)for(let column=0;column<3;column+=1)covariance[row][column]+=d[row]*d[column]/points.length;
  }
  const eigen=eigenSymmetric3(covariance);
  const radii=eigen.map(item=>Math.sqrt(item.value*3));
  if (radii.some(value=>!Number.isFinite(value)||value<1e-5)) return null;
  return {center,radii,basis:eigen.map(item=>item.vector)};
}

export function toGameCharacterParts(packet, character="rabbit") {
  const validation=validateCharacterPacket(packet,character);
  if(!validation.ok)return {ok:false,errors:validation.errors,parts:[]};
  const source=packet.strokes;
  const all=source.flatMap(part=>part.points);
  const min=[0,1,2].map(axis=>Math.min(...all.map(point=>point[axis])));
  const max=[0,1,2].map(axis=>Math.max(...all.map(point=>point[axis])));
  const height=Math.max(max[1]-min[1],1e-4),scale=1.55/height;
  const centerX=(min[0]+max[0])/2,centerZ=(min[2]+max[2])/2;
  const parts=[];
  for(const stroke of source){
    const fitted=fitEllipsoid(stroke.points);
    if(!fitted) return {ok:false,errors:["ellipsoid-fit-failed"],parts:[]};
    const center=[
      (fitted.center[0]-centerX)*scale,
      (fitted.center[1]-min[1])*scale+.08,
      -(fitted.center[2]-centerZ)*scale
    ];
    const basis=fitted.basis.map(vector=>[vector[0],vector[1],-vector[2]]);
    parts.push({
      name:stroke.jointName||stroke.name||"osa",
      material:stroke.material||"rabbit-fur",
      color:stroke.color||"#e8dcc8",
      center,
      radii:fitted.radii.map(value=>value*scale),
      basis,
      bone:GAME_BONE[stroke.jointName]||null,
      jointName:stroke.jointName,
      parentJoint:stroke.parentJoint??null,
      sourceCharacterId:stroke.sourceCharacterId||stroke.sourceId,
      libraryModel:stroke.libraryModel||character,
      sourceStroke:clone(stroke)
    });
  }
  return {ok:true,parts,sourceParts:source.length,sourceBytes:validation.bytes};
}

export function characterLibraryStatus(storage) {
  return Object.fromEntries(Object.keys(CHARACTER_LIBRARY).map(character => {
    const result = readCharacterPacket(storage, character);
    return [character, { saved: result.ok, parts: result.parts || 0, errors: result.errors || [] }];
  }));
}
