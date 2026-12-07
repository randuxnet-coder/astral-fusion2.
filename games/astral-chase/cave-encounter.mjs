// PUPU-CAVE-DEFENSE01: deterministic encounter policy for the cave.
// This module is intentionally side-effect free. The game loop must apply the
// returned intent only after checking collision geometry and a valid exit path.
export const CAVE_ENCOUNTER = Object.freeze({
  warningDistance: 1.65,
  defenseDistance: 0.95,
  retreatDistance: 1.35,
  minimumExitRoutes: 1
});

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const finitePoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);

export function snakeEncounterState({ inCave, rabbit, snake, warningActive = false }) {
  if (!inCave || !finitePoint(rabbit) || !finitePoint(snake)) return "calm";
  const d = distance(rabbit, snake);
  if (d <= CAVE_ENCOUNTER.defenseDistance) return "defend";
  if (d <= CAVE_ENCOUNTER.warningDistance || warningActive) return "warn";
  return "calm";
}

// Candidate routes are supplied by the cave navigation/collision layer.
// A route is usable only when it is open and leaves at least one exit reachable.
export function chooseRabbitEscape({ rabbit, snake, candidates, exitRoutes = 0 }) {
  if (!finitePoint(rabbit) || !finitePoint(snake) || !Array.isArray(candidates)) {
    return { action: "hold", target: null, reason: "invalid-navigation-data" };
  }
  if (exitRoutes < CAVE_ENCOUNTER.minimumExitRoutes) {
    return { action: "hold", target: null, reason: "no-verified-exit" };
  }
  const safe = candidates.filter(c =>
    finitePoint(c) && c.open === true && c.exitReachable === true &&
    distance(c, snake) >= CAVE_ENCOUNTER.retreatDistance
  );
  if (!safe.length) {
    return { action: "hold", target: null, reason: "no-safe-open-route" };
  }
  safe.sort((a, b) =>
    (b.exitClearance ?? 0) - (a.exitClearance ?? 0) ||
    distance(b, snake) - distance(a, snake)
  );
  return {
    action: "evade",
    target: { x: safe[0].x, z: safe[0].z },
    reason: "keep-exit-open"
  };
}

// The snake may signal and make a short defensive feint, but must never choose
// a destination that blocks the rabbit's only verified exit.
export function snakeDefenseIntent({ state, snake, rabbit, exitRoutes = 0, retreatTarget = null }) {
  if (state !== "defend" || !finitePoint(snake) || !finitePoint(rabbit)) {
    return { action: "idle", target: null };
  }
  if (exitRoutes <= CAVE_ENCOUNTER.minimumExitRoutes) {
    return { action: "yield", target: finitePoint(retreatTarget) ? { ...retreatTarget } : null };
  }
  return { action: "warning-feint", target: { x: rabbit.x, z: rabbit.z } };
}
