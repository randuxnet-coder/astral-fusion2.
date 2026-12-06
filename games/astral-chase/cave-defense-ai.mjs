/**
 * CAVE-DEFENSE01: deterministic, non-verbal snake defense rules.
 * Pure simulation helpers; no rendering, input, or persistence side effects.
 */
export const CAVE_DEFENSE = Object.freeze({
  warningDistance: 1.65,
  defenseDistance: 0.92,
  releaseDistance: 2.15,
  minimumExitClearance: 0.72,
  lateralStep: 0.58,
  defenseSpeed: 0.42
});

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const normalize = (x, z) => {
  const length = Math.hypot(x, z) || 1;
  return { x: x / length, z: z / length };
};

/**
 * The snake only reacts when the rabbit enters its personal space.
 * It warns first, then performs a short defensive sidestep; it never pursues.
 */
export function evaluateCaveEncounter({ rabbit, snake, state = 'calm', inNarrowTunnel = false }) {
  const d = distance(rabbit, snake);
  if (!inNarrowTunnel || d > CAVE_DEFENSE.releaseDistance) {
    return { state: 'calm', action: 'none', distance: d, pursue: false, attack: false };
  }
  if (d <= CAVE_DEFENSE.defenseDistance) {
    return { state: 'defending', action: 'defensive-sidestep', distance: d, pursue: false, attack: false };
  }
  if (d <= CAVE_DEFENSE.warningDistance || state === 'warning') {
    return { state: 'warning', action: 'warning-pose', distance: d, pursue: false, attack: false };
  }
  return { state: 'calm', action: 'none', distance: d, pursue: false, attack: false };
}

/**
 * Selects an already-validated free rabbit step. A step is rejected if it
 * removes the last known route to an exit or comes too close to the snake.
 * Callers must provide candidates produced by the cave collision/path system.
 */
export function chooseRabbitEscapeStep({ rabbit, snake, candidates = [], reachableExitCount = 1 }) {
  if (reachableExitCount < 1) return { ok: false, reason: 'no-reachable-exit', step: null };
  const safe = candidates.filter(c =>
    c && Number.isFinite(c.x) && Number.isFinite(c.z) &&
    c.clear !== false &&
    c.reachableExitCount !== 0 &&
    distance(c, snake) >= CAVE_DEFENSE.minimumExitClearance
  );
  if (!safe.length) return { ok: false, reason: 'no-safe-step', step: null };
  const ranked = safe.map(step => ({
    step,
    score: (step.exitProgress ?? 0) * 2 + distance(step, snake) * 0.7 -
      distance(step, rabbit) * 0.15
  })).sort((a, b) => b.score - a.score);
  return { ok: true, reason: 'safe-route-preserved', step: { x: ranked[0].step.x, z: ranked[0].step.z } };
}

/**
 * Defensive movement is deliberately lateral and bounded. It does not move
 * toward the rabbit and is suppressed if the proposed point blocks the exit.
 */
export function getSnakeDefenseStep({ snake, rabbit, exitDirection, proposedStepIsSafe = true }) {
  if (!proposedStepIsSafe) return { x: snake.x, z: snake.z, moved: false };
  const away = normalize(snake.x - rabbit.x, snake.z - rabbit.z);
  const exit = normalize(exitDirection?.x ?? 0, exitDirection?.z ?? 1);
  const sideA = { x: -exit.z, z: exit.x };
  const sideB = { x: exit.z, z: -exit.x };
  const side = sideA.x * away.x + sideA.z * away.z >= sideB.x * away.x + sideB.z * away.z ? sideA : sideB;
  return {
    x: snake.x + side.x * CAVE_DEFENSE.lateralStep,
    z: snake.z + side.z * CAVE_DEFENSE.lateralStep,
    moved: true
  };
}
