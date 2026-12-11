/**
 * Seikka waypoint navigation 01 — long-press destination + self-steering.
 *
 * Pure module (no DOM, no Liitutaulu): given the dragon's flight state it
 * produces the same {throttle, turn, lift} input the stick/keyboard would,
 * steering the dragon to a waypoint set from the 2D map. No teleport: the
 * dragon flies the legs of a planned route and the navigator only reports
 * arrival when the dragon is actually there.
 *
 * Route planning uses the existing Sky route graph (games/seikka/field01.mjs)
 * and the existing BFS (findRealmRoute). Direct flight is used when the
 * segment is clear; a terrain ridge higher than the flight corridor makes
 * the direct segment "blocked" and the route detours through the graph.
 * The dragon flies, so this is a corridor check, not a ground-obstacle
 * check: the route graph marks the known safe sky-routes.
 */
import { SEIKKA_FIELD01, findRealmRoute } from "./field01.mjs";

export const WAYPOINT_ARRIVAL_RADIUS = 1.5;
export const WAYPOINT_REACHED_RADIUS = 1.2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finitePoint2 = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) &&
  (p.y === undefined || Number.isFinite(p.y));

/** Normalise an angle to [-PI, PI]. */
export function wrapAngle(a) {
  let v = a % (Math.PI * 2);
  if (v > Math.PI) v -= Math.PI * 2;
  if (v < -Math.PI) v += Math.PI * 2;
  return v;
}

/** Nearest route-graph node (XZ) to a world point. */
export function nearestRouteNode(point, realm = SEIKKA_FIELD01.realms[0]) {
  let best = null, bestD = Infinity;
  for (const n of realm.nodes) {
    const d = Math.hypot(n.xyz[0] - point.x, n.xyz[2] - point.z);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best ? { id: best.id, x: best.xyz[0], z: best.xyz[2] } : null;
}

function segmentBlocked(from, to, terrainSample) {
  if (typeof terrainSample !== "function") return false;
  const samples = 16;
  let hFrom = NaN, hTo = NaN, maxMid = -Infinity, seen = 0;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const h = terrainSample(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t);
    if (!Number.isFinite(h)) continue;
    seen++;
    if (i === 0) hFrom = h;
    if (i === samples) hTo = h;
    if (i > 0 && i < samples && h > maxMid) maxMid = h;
  }
  if (seen < 2 || !Number.isFinite(hFrom) || !Number.isFinite(hTo)) return false;
  // A ridge counts as blocking when it rises clearly above both ends of
  // the flight corridor (2 world units of clearance).
  return maxMid > Math.max(hFrom, hTo) + 2;
}

/**
 * Plan legs from `from` to `to`.
 * Returns { legs: [{x, z}, ...], viaGraph: boolean }. The last leg is
 * always the destination itself; intermediate legs are route-graph nodes.
 */
export function planWaypointRoute({ from, to, terrainSample = null, realm = SEIKKA_FIELD01.realms[0] } = {}) {
  if (!finitePoint2(from) || !finitePoint2(to)) return null;
  const target = Number.isFinite(to.y) ? { x: to.x, y: to.y, z: to.z } : { x: to.x, z: to.z };
  if (Math.hypot(to.x - from.x, to.z - from.z) < WAYPOINT_ARRIVAL_RADIUS) {
    return { legs: [target], viaGraph: false };
  }
  if (!segmentBlocked(from, to, terrainSample)) {
    return { legs: [target], viaGraph: false };
  }
  const startNode = nearestRouteNode(from, realm);
  const endNode = nearestRouteNode(to, realm);
  if (!startNode || !endNode) return { legs: [target], viaGraph: false };
  const ids = findRealmRoute(realm, startNode.id, endNode.id);
  if (!ids.length) return { legs: [target], viaGraph: false };
  const byId = new Map(realm.nodes.map(n => [n.id, n]));
  const legs = [];
  for (const id of ids) {
    const n = byId.get(id);
    if (!n) continue;
    const leg = { x: n.xyz[0], z: n.xyz[2] };
    const prev = legs[legs.length - 1];
    if (prev && Math.hypot(leg.x - prev.x, leg.z - prev.z) < 0.5) continue;
    legs.push(leg);
  }
  // Drop graph legs the dragon is already standing on / the target sits on.
  const legsKept = legs.filter((leg, i) => {
    if (i === 0 && Math.hypot(leg.x - from.x, leg.z - from.z) < WAYPOINT_ARRIVAL_RADIUS) return false;
    if (i === legs.length - 1 && Math.hypot(leg.x - to.x, leg.z - to.z) < WAYPOINT_ARRIVAL_RADIUS) return false;
    return true;
  });
  legsKept.push(target);
  return { legs: legsKept, viaGraph: true };
}

export function createWaypointNavigator({ terrainSample = null } = {}) {
  let target = null, legs = [], index = 0, done = false, viaGraph = false, startY = null;

  function setTarget(from, to) {
    const planned = planWaypointRoute({ from, to, terrainSample });
    if (!planned) return null;
    target = Number.isFinite(to.y) ? { x: to.x, y: to.y, z: to.z } : { x: to.x, z: to.z };
    legs = planned.legs;
    index = 0;
    done = false;
    viaGraph = planned.viaGraph;
    startY = Number.isFinite(from?.y) ? from.y : null;
    return status();
  }
  function clear() {
    target = null; legs = []; index = 0; done = false; viaGraph = false; startY = null;
  }
  function active() {
    return target !== null && !done;
  }
  function status() {
    if (!target) return null;
    return {
      target: { ...target },
      legs: legs.map(l => ({ ...l })),
      index, done, viaGraph
    };
  }
  /**
   * Steering input for the current flight state, or null when the
   * destination is reached (or there is no active waypoint).
   * state: { position: [x, y, z], yaw, airborne, groundY }.
   */
  function inputFor(state) {
    if (!active()) return null;
    const pos = state?.position;
    if (!Array.isArray(pos) || pos.length !== 3 || !pos.every(Number.isFinite)) return null;
    const yaw = Number.isFinite(state.yaw) ? state.yaw : 0;
    const groundY = Number.isFinite(state.groundY) ? state.groundY : pos[1];
    while (index < legs.length) {
      const leg = legs[index];
      const dx = leg.x - pos[0], dz = leg.z - pos[2];
      const dist = Math.hypot(dx, dz);
      const isFinal = index === legs.length - 1;
      const targetY = isFinal && Number.isFinite(target?.y) ? target.y : null;
      const altitudeError = targetY === null ? 0 : targetY - pos[1];
      // Intermediate graph legs only need a near pass; the final target
      // needs a precise arrival. A target with a known height (a crystal
      // marker) is not reached by passing under/over it: the violet
      // crystal sits 7 units above home while the old autopilot cruised
      // at groundY+3 and descended to groundY+2.4, outside the 2.7-unit
      // collect radius, so it could never be collected by waypoint.
      const radius = isFinal ? WAYPOINT_ARRIVAL_RADIUS : 3;
      if (dist < radius && (targetY === null || Math.abs(altitudeError) <= 2.2)) {
        index++;
        continue;
      }
      const desiredYaw = Math.atan2(dx, -dz);
      const yawErr = wrapAngle(desiredYaw - yaw);
      const turn = clamp(yawErr * 2, -1, 1);
      // Badly misaligned: turn (nearly) in place instead of flying past
      // the leg at full speed and circling it. Close to a height target
      // but far above/below it, slow down so altitude can converge
      // instead of orbiting past the collect radius.
      let throttle = Math.abs(yawErr) > 0.9 ? 0.15 : dist > 10 ? 1 : dist > 4 ? 0.7 : 0.4;
      if (isFinal && targetY !== null && dist < 4 && Math.abs(altitudeError) > 2.2) {
        throttle = Math.min(throttle, 0.12);
      }
      let lift;
      if (!state.airborne) {
        lift = 1; // spool up and take off
      } else {
        const baseAlt = groundY + 3;
        const finalAlt = targetY ?? groundY + Math.max(0.5, dist * 0.4);
        // Never command an immediate drop from the altitude the journey
        // was set at: cruise at the higher of the safe base, the target
        // height and the (capped) starting height, then blend to the
        // final altitude over the last stretch of the approach.
        const cruiseAlt = Math.max(
          baseAlt,
          targetY ?? baseAlt,
          startY === null ? baseAlt : Math.min(pos[1], startY)
        );
        const blend = clamp((dist - 4) / 14, 0, 1);
        const desiredAlt = isFinal
          ? finalAlt + (cruiseAlt - finalAlt) * blend
          : cruiseAlt;
        const verticalSpeed = Number.isFinite(state.verticalSpeed) ? state.verticalSpeed : 0;
        // 0.43 is the flight model's hover lift; the vertical-speed term
        // damps the climb/descent so the dragon settles on the target
        // height instead of oscillating through the collect radius.
        lift = clamp(0.43 + (desiredAlt - pos[1]) * 0.3 - verticalSpeed * 0.25, -1, 1);
      }
      return { throttle, turn, lift };
    }
    done = true;
    return null;
  }
  function reached(state) {
    if (!active() || !target) return false;
    const pos = state?.position;
    if (!Array.isArray(pos) || pos.length !== 3) return false;
    if (Math.hypot(target.x - pos[0], target.z - pos[2]) >= WAYPOINT_REACHED_RADIUS) return false;
    return !Number.isFinite(target.y) || Math.abs(target.y - pos[1]) <= 2.2;
  }
  return Object.freeze({ setTarget, clear, active, status, inputFor, reached });
}
