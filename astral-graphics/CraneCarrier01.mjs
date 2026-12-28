// Crane carrier platform — pure geometry/state helpers for the Senaatintori lift test.
export const CRANE_CARRIER = Object.freeze({
  width: 4.6,
  length: 7.2,
  floorThickness: 0.18,
  railHeight: 0.72,
  vehicleWidth: 2.04,
  vehicleLength: 4.24,
  edgeMargin: 0.16,
  groundTolerance: 0.06,
});

const finite = (n, fallback = 0) => Number.isFinite(Number(n)) ? Number(n) : fallback;
const EPSILON = 1e-9;

export function carrierFloorY(loadCenterY) {
  return finite(loadCenterY) - 1 + CRANE_CARRIER.floorThickness;
}

export function carrierIsGrounded(hookY, groundHookY = 4) {
  return finite(hookY, groundHookY) <= groundHookY + CRANE_CARRIER.groundTolerance;
}

export function carrierWorldToLocal(x, z, pose) {
  const dx = finite(x) - finite(pose.x);
  const dz = finite(z) - finite(pose.z);
  const c = Math.cos(finite(pose.yaw));
  const s = Math.sin(finite(pose.yaw));
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

export function carrierLocalToWorld(x, z, pose) {
  const c = Math.cos(finite(pose.yaw));
  const s = Math.sin(finite(pose.yaw));
  return {
    x: finite(pose.x) + finite(x) * c + finite(z) * s,
    z: finite(pose.z) - finite(x) * s + finite(z) * c,
  };
}

export function carrierContainsPoint(x, z, pose, margin = 0) {
  if (!pose) return false;
  const p = carrierWorldToLocal(x, z, pose);
  const mx = Math.max(0, finite(margin));
  return Math.abs(p.x) <= CRANE_CARRIER.width / 2 - mx + EPSILON
    && Math.abs(p.z) <= CRANE_CARRIER.length / 2 - mx + EPSILON;
}

export function carrierClampPoint(x, z, pose, margin = 0.38) {
  const p = carrierWorldToLocal(x, z, pose);
  const mx = Math.max(0, finite(margin));
  const hx = Math.max(0, CRANE_CARRIER.width / 2 - mx);
  const hz = Math.max(0, CRANE_CARRIER.length / 2 - mx);
  const lx = Math.max(-hx, Math.min(hx, p.x));
  const lz = Math.max(-hz, Math.min(hz, p.z));
  const c = Math.cos(finite(pose.yaw));
  const s = Math.sin(finite(pose.yaw));
  return {
    x: finite(pose.x) + lx * c + lz * s,
    z: finite(pose.z) - lx * s + lz * c,
  };
}

export function carrierVehicleWithinWidth(vehicle, pose, margin = CRANE_CARRIER.edgeMargin) {
  if (!vehicle || !pose) return false;
  const p = carrierWorldToLocal(vehicle.x, vehicle.z, pose);
  const relativeYaw = finite(vehicle.yaw) - finite(pose.yaw);
  const c = Math.abs(Math.cos(relativeYaw));
  const s = Math.abs(Math.sin(relativeYaw));
  const halfX = (CRANE_CARRIER.vehicleWidth * c + CRANE_CARRIER.vehicleLength * s) / 2;
  return Math.abs(p.x) + halfX <= CRANE_CARRIER.width / 2 - Math.max(0, finite(margin)) + EPSILON;
}

export function carrierVehicleFits(vehicle, pose, margin = CRANE_CARRIER.edgeMargin) {
  if (!vehicle || !pose) return false;
  const p = carrierWorldToLocal(vehicle.x, vehicle.z, pose);
  const relativeYaw = finite(vehicle.yaw) - finite(pose.yaw);
  const c = Math.abs(Math.cos(relativeYaw));
  const s = Math.abs(Math.sin(relativeYaw));
  const halfX = (CRANE_CARRIER.vehicleWidth * c + CRANE_CARRIER.vehicleLength * s) / 2;
  const halfZ = (CRANE_CARRIER.vehicleWidth * s + CRANE_CARRIER.vehicleLength * c) / 2;
  const mx = Math.max(0, finite(margin));
  return Math.abs(p.x) + halfX <= CRANE_CARRIER.width / 2 - mx + EPSILON
    && Math.abs(p.z) + halfZ <= CRANE_CARRIER.length / 2 - mx + EPSILON;
}
