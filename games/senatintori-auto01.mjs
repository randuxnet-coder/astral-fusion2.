/**
 * Taikuri 3.0 Senaatintori — avoauton puhdas ajofysiikka.
 *
 * Ei renderöintiä eikä NPC-logiikkaa: tämä moduuli käsittelee auton
 * nopeuden, ohjauksen ja kiinteiden rakennusesteiden törmäykset.
 * Hahmon NPC-immuniteetti kytketään vasta pelin integraatiossa
 * ajoneuvotilan perusteella.
 */
export const SENATINTORI_CAR_MAX_SPEED_M_S = 12; // noin 43 km/h
export const SENATINTORI_CAR_REVERSE_SPEED_M_S = 3;
export const SENATINTORI_CAR_ACCEL_M_S2 = 6;
export const SENATINTORI_CAR_BRAKE_M_S2 = 11;
export const SENATINTORI_CAR_STEER_RATE_RAD_S = 1.35;
export const SENATINTORI_CAR_COLLISION_RADIUS_M = 1.15;
export const SENATINTORI_CAR_HEIGHT_M = 1.55;
export const SENATINTORI_CAR_SUBSTEP_M = 0.2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : 0));

/** Ympyrän ja rakennuksen AABB-laatikon leikkaus. */
export function senatintoriCarCollidesAt(x, z, colliders, y = 0, radius = SENATINTORI_CAR_COLLISION_RADIUS_M) {
  if (!Array.isArray(colliders)) return false;
  for (const c of colliders) {
    if (!c || (c.kind !== "building" && c.kind !== "fill-block")) continue;
    if (!Array.isArray(c.min) || !Array.isArray(c.max)) continue;
    const [minX, minY, minZ] = c.min;
    const [maxX, maxY, maxZ] = c.max;
    if (Number.isFinite(y) && (y + SENATINTORI_CAR_HEIGHT_M <= minY || y >= maxY)) continue;
    const px = clamp(x, minX, maxX);
    const pz = clamp(z, minZ, maxZ);
    if ((x - px) ** 2 + (z - pz) ** 2 < radius ** 2) return true;
  }
  return false;
}

/** Luo ajoneuvon alkutilan. yaw=0 osoittaa +Z-suuntaan. */
export function createSenatintoriCarState({ x = 0, z = 0, yaw = 0 } = {}) {
  return { x, z, yaw, speed: 0, mode: "parked" };
}

/**
 * Yksi ajofysiikan askel.
 * input: throttle -1..1, steer -1..1 (negatiivinen = vasen),
 * brake 0..1. dt rajataan enintään 0,1 sekuntiin.
 * Esteeseen osuva osasiirto pysäyttää auton ennen seinää.
 */
export function senatintoriCarStep(state, input = {}, dt = 0, env = {}) {
  const s = { ...state };
  const step = clamp(dt, 0, 0.1);
  if (step <= 0 || s.mode !== "driving") return s;
  const throttle = clamp(input.throttle, -1, 1);
  const steer = clamp(input.steer, -1, 1);
  const brake = clamp(input.brake, 0, 1);
  const target = throttle >= 0
    ? throttle * SENATINTORI_CAR_MAX_SPEED_M_S
    : throttle * SENATINTORI_CAR_REVERSE_SPEED_M_S;
  const accel = brake > 0
    ? SENATINTORI_CAR_BRAKE_M_S2 * brake
    : SENATINTORI_CAR_ACCEL_M_S2;
  const delta = clamp(target - s.speed, -accel * step, accel * step);
  s.speed += delta;
  if (Math.abs(throttle) < 0.01 && brake < 0.01) {
    const drag = Math.min(Math.abs(s.speed), 1.4 * step);
    s.speed -= Math.sign(s.speed) * drag;
  }
  if (brake > 0 && Math.abs(s.speed) < 0.05) s.speed = 0;
  const speedFactor = Math.min(1, Math.abs(s.speed) / 2);
  s.yaw += steer * SENATINTORI_CAR_STEER_RATE_RAD_S * speedFactor * step * Math.sign(s.speed || 1);
  const distance = s.speed * step;
  const count = Math.max(1, Math.ceil(Math.abs(distance) / SENATINTORI_CAR_SUBSTEP_M));
  const dx = Math.sin(s.yaw) * distance / count;
  const dz = Math.cos(s.yaw) * distance / count;
  const groundYAt = typeof env.groundYAt === "function" ? env.groundYAt : () => 0;
  for (let i = 0; i < count; i++) {
    const nx = s.x + dx;
    const nz = s.z + dz;
    if (senatintoriCarCollidesAt(nx, nz, env.colliders, groundYAt(nx, nz))) {
      s.speed = 0;
      break;
    }
    s.x = nx;
    s.z = nz;
  }
  return s;
}
