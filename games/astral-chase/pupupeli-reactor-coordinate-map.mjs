// Explicit first-pass coordinate mapping from the Pupupeli playfield to the
// reactor's normalized visual scene. These are visual units, not physical dimensions.
export const PUPU_REACTOR_COORDINATES = Object.freeze({
  schema: "astral.pupupeli-reactor-coordinates.v1",
  scale: 0.42,
  origin: Object.freeze([0, 0, 4.15]),
  status: "INITIAL_VISUAL_MAPPING_NOT_DEVICE_VALIDATED"
});

export function mapPupupeliPointToReactor(point) {
  if (!Array.isArray(point) || point.length !== 3 || !point.every(Number.isFinite)) {
    throw new TypeError("pupupeli-reactor-point-invalid");
  }
  const { scale, origin } = PUPU_REACTOR_COORDINATES;
  return point.map((value, axis) => (value - origin[axis]) * scale);
}

export function mapPupupeliDistanceToReactor(distance) {
  if (!Number.isFinite(distance) || distance <= 0) throw new TypeError("pupupeli-reactor-distance-invalid");
  return distance * PUPU_REACTOR_COORDINATES.scale;
}

export function mapPupupeliRootToReactor(root) {
  if (!root || !Array.isArray(root.position) || root.position.length !== 3 ||
      !root.position.every(Number.isFinite)) throw new TypeError("pupupeli-reactor-root-invalid");
  const scale = PUPU_REACTOR_COORDINATES.scale;
  const localScale = root.scale || [1, 1, 1];
  if (!Array.isArray(localScale) || localScale.length !== 3 ||
      !localScale.every(value => Number.isFinite(value) && value > 0)) {
    throw new TypeError("pupupeli-reactor-root-scale-invalid");
  }
  return {
    ...root,
    position: mapPupupeliPointToReactor(root.position),
    scale: localScale.map(value => value * scale)
  };
}
