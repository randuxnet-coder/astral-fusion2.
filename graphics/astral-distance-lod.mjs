// Astral shared graphics policy: triangle budget follows inverse-square camera distance.
// Geometry/source data is never modified. Renderers provide prebuilt LOD meshes.
export function triangleBudgetAtDistance({
  referenceTriangles,
  referenceDistance,
  distance,
  minimumTriangles = 64
} = {}) {
  if (!Number.isFinite(referenceTriangles) || referenceTriangles < 1 ||
      !Number.isFinite(referenceDistance) || referenceDistance <= 0 ||
      !Number.isFinite(distance) || distance < 0 ||
      !Number.isFinite(minimumTriangles) || minimumTriangles < 1) {
    return { ok:false, error:"lod-input-invalid" };
  }
  const ratio = referenceDistance / Math.max(distance, referenceDistance);
  const target = Math.max(minimumTriangles, referenceTriangles * ratio * ratio);
  return {
    ok:true,
    targetTriangles:Math.min(referenceTriangles, Math.floor(target)),
    densityRatio:Math.min(1, ratio * ratio)
  };
}

export function selectDistanceLod({
  levels,
  distance,
  referenceDistance,
  referenceTriangles,
  minimumTriangles = 64
} = {}) {
  if (!Array.isArray(levels) || !levels.length ||
      levels.some(level => !level || !Number.isInteger(level.triangles) ||
        level.triangles < 1 || level.mesh == null)) {
    return { ok:false, error:"lod-levels-invalid" };
  }
  const budget = triangleBudgetAtDistance({
    referenceTriangles, referenceDistance, distance, minimumTriangles
  });
  if (!budget.ok) return budget;
  const ordered = [...levels].sort((a,b)=>b.triangles-a.triangles);
  const selected = ordered.find(level=>level.triangles<=budget.targetTriangles) || ordered.at(-1);
  return {
    ok:true,
    level:selected,
    targetTriangles:budget.targetTriangles,
    selectedTriangles:selected.triangles,
    densityRatio:budget.densityRatio
  };
}
