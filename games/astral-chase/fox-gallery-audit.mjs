// CP06d: strict source and generated-surface audit for the editable Fox library.
// Editable XYZ guide rings remain intact alongside the generated triangle surface.
import { buildFoxCharacter, FOX_LIBRARY_KEY, toLiitutauluFoxStrokes } from "./fox-character.mjs";

const MATERIAL_IDS = new Set(["fox-fur","fox-cream","fox-white","fox-dark","fox-pink","fox-black"]);
const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);

export function createCanonicalFoxLibraryPacket() {
  const character = buildFoxCharacter();
  return {
    schema: FOX_LIBRARY_KEY,
    name: character.name,
    version: 1,
    editable: true,
    materials: character.materials.map(item => ({ ...item })),
    strokes: toLiitutauluFoxStrokes(character)
  };
}

export function auditFoxGallerySourcePacket(packet) {
  const errors = [];
  if (!isObject(packet)) return { ok: false, registrationReady: false, errors: ["packet-not-object"] };
  if (packet.schema !== FOX_LIBRARY_KEY) errors.push("library-key-mismatch");
  if (!Number.isInteger(packet.version) || packet.version < 1) errors.push("packet-version");
  if (!Array.isArray(packet.materials) || packet.materials.length < 1) errors.push("materials-missing");
  const materials = Array.isArray(packet.materials) ? packet.materials : [];
  const materialIds = new Set();
  for (const material of materials) {
    if (!isObject(material) || typeof material.id !== "string" || !MATERIAL_IDS.has(material.id) ||
        materialIds.has(material.id) || typeof material.color !== "string") errors.push("material-invalid");
    else materialIds.add(material.id);
  }
  for (const id of MATERIAL_IDS) if (!materialIds.has(id)) errors.push("material-set-incomplete");

  const rig = buildFoxCharacter().rig;
  const rigByName = new Map();
  for (const bone of rig) {
    if (!bone || typeof bone.name !== "string" || rigByName.has(bone.name)) errors.push("rig-joint-invalid");
    else rigByName.set(bone.name, bone);
  }
  for (const bone of rig) {
    if (bone.parent != null && !rigByName.has(bone.parent)) errors.push("rig-parent-missing");
  }

  const strokes = Array.isArray(packet.strokes) ? packet.strokes : [];
  if (strokes.length < 30 || strokes.length > 100) errors.push("part-count");
  const sourceIds = new Set(), jointNames = new Set();
  let triangleParts = 0, pointCount = 0, edgeCount = 0;
  for (const part of strokes) {
    if (!isObject(part)) { errors.push("part-invalid"); continue; }
    const sourceId = part.sourceCharacterId || part.sourceId;
    if (typeof sourceId !== "string" || !sourceId.startsWith("astral-fox-01:") || sourceIds.has(sourceId)) errors.push("source-id-invalid");
    else sourceIds.add(sourceId);
    if (typeof part.jointName !== "string" || !rigByName.has(part.jointName) || jointNames.has(part.jointName)) errors.push("joint-binding-invalid");
    else {
      jointNames.add(part.jointName);
      if ((part.parentJoint ?? null) !== (rigByName.get(part.jointName)?.parent ?? null)) errors.push("joint-parent-mismatch");
    }
    if (!MATERIAL_IDS.has(part.material) || !materialIds.has(part.material)) errors.push("part-material-invalid");
    if (!Array.isArray(part.points) || part.points.length < 36 ||
        part.points.some(point => !Array.isArray(point) || point.length !== 3 || point.some(value => !Number.isFinite(value)))) {
      errors.push("part-points-invalid");
    } else pointCount += part.points.length;
    if (!Array.isArray(part.edges) || part.edges.length < 36 ||
        part.edges.some(edge => !Array.isArray(edge) || edge.length !== 2 ||
          edge.some(index => !Number.isInteger(index) || index < 0 || index >= (part.points?.length || 0)))) {
      errors.push("part-edges-invalid");
    } else edgeCount += part.edges.length;
    const vertices = part.surfaceVertices;
    const faces = part.triangles;
    const surfaceOk = Array.isArray(vertices) && vertices.length >= 100 && vertices.every(point => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite)) && Array.isArray(faces) && faces.length >= 100 && faces.every(face => Array.isArray(face) && face.length === 3 && face.every(index => Number.isInteger(index) && index >= 0 && index < vertices.length) && new Set(face).size === 3) && Array.isArray(part.normals) && part.normals.length === vertices.length && part.normals.every(normal => Array.isArray(normal) && normal.length === 3 && normal.every(Number.isFinite)) && Array.isArray(part.uvs) && part.uvs.length === vertices.length && part.uvs.every(uv => Array.isArray(uv) && uv.length === 2 && uv.every(Number.isFinite));
    if (surfaceOk) triangleParts += 1;
    else if (part.triangles != null || part.surfaceVertices != null) errors.push("surface-mesh-invalid");
  }
  const structuralOk = errors.length === 0;
  const registrationReady = structuralOk && triangleParts === strokes.length;
  return {
    ok: structuralOk,
    registrationReady,
    errors,
    sourceRepresentation: registrationReady ? "triangle-mesh-parts-with-editable-source" : "editable-xyz-guide-rings",
    reason: !structuralOk ? "source-packet-invalid" : !registrationReady ? "triangle-mesh-not-yet-generated-or-invalid" : null,
    parts: strokes.length,
    rigJoints: rig.length,
    boundJoints: jointNames.size,
    materials: materialIds.size,
    points: pointCount,
    edges: edgeCount,
    triangleParts
  };
}
