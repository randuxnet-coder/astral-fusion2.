/**
 * Seikka: hattutempun jänisjakso.
 * Puhdas liikelogiikka: sama jänis väistää kentän kristalleja ja
 * yrittää uudelleen suunnasta, jos rakennus estää etenemisen.
 */
import { resolveWizardMove } from "../astral-graphics/taikuri-3-0-logic01.mjs";

export const HATTUTEMPPU_ANIMAATIO_S = 3.5;
export const JANIS_HOUKUTUS_S = 33;
export const JANIS_NOPEUS_M_S = 2.8;
export const JANIS_KRISTALLI_TURVASATE_M = 12;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Siirtää jänistä poispäin kentällä olevista kristalleista.
 * Jokaisella askeleella suunta lasketaan uudelleen; jos suora
 * eteneminen törmää, kokeillaan viereisiä suuntia.
 */
export function hattutemppuJanisStep(rabbit, crystals, dt, colliders, groundYAt = () => 0.06) {
  if (!rabbit || !Number.isFinite(rabbit.x) || !Number.isFinite(rabbit.z)) return null;
  const step = Math.min(0.1, Math.max(0, Number(dt) || 0)) * JANIS_NOPEUS_M_S;
  if (step <= 0) return { x: rabbit.x, z: rabbit.z, yaw: rabbit.yaw || 0 };
  let vx = 0, vz = 0;
  for (const c of crystals || []) {
    if (c.state !== "field") continue;
    const dx = rabbit.x - c.x, dz = rabbit.z - c.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4 || d >= JANIS_KRISTALLI_TURVASATE_M * 2) continue;
    const weight = (JANIS_KRISTALLI_TURVASATE_M * 2 - d) / (JANIS_KRISTALLI_TURVASATE_M * 2);
    vx += (dx / d) * weight * weight;
    vz += (dz / d) * weight * weight;
  }
  if (Math.hypot(vx, vz) < 1e-5) {
    // Kun lähistöllä ei ole kristallia, jänis jatkaa rauhallista
    // kiertävää liikettä eikä jää paikalleen.
    const yaw = rabbit.yaw || 0;
    vx = Math.sin(yaw + 0.65);
    vz = Math.cos(yaw + 0.65);
  }
  const baseYaw = Math.atan2(vx, vz);
  const offsets = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI];
  for (const offset of offsets) {
    const yaw = baseYaw + offset;
    const nx = clamp(rabbit.x + Math.sin(yaw) * step, -160, 160);
    const nz = clamp(rabbit.z + Math.cos(yaw) * step, -140, 140);
    const resolved = resolveWizardMove(rabbit.x, rabbit.z, nx, nz, colliders || [], {
      groundYAt, stairsAt: () => false, radius: 0.2,
    });
    if (resolved.moved) return { x: resolved.x, z: resolved.z, yaw: Math.atan2(resolved.x - rabbit.x, resolved.z - rabbit.z) };
  }
  return { x: rabbit.x, z: rabbit.z, yaw: baseYaw };
}
