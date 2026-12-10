/**
 * Seikka Flight 01 — deterministic first-flight lesson model.
 * Pure gameplay contract; the Liitutaulu actor/camera adapter is a separate step.
 */
export const SEIKKA_FLIGHT01 = Object.freeze({
  id: "seikka.flight01", version: 1, maxAltitude: 30,
  takeoffSpeed: 2.4, maxSpeed: 9,
  controls: Object.freeze(["throttle", "turn", "lift", "takeoff", "land"]),
  lesson: Object.freeze(["takeoff", "turn", "climb", "land"])
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = Number.isFinite;
const vector = v => Array.isArray(v) && v.length === 3 && v.every(finite);

export function createSeikkaFlightState({ position = [0, 0, 0], heading = 0 } = {}) {
  if (!vector(position) || !finite(heading)) throw new TypeError("Flight start must be finite XYZ and heading");
  return { version: 1, position: position.slice(), groundY: position[1], heading,
    speed: 0, verticalSpeed: 0, pitch: 0, phase: "grounded", flightSeconds: 0,
    totalTurn: 0, lesson: { takeoff: false, turn: false, climb: false, land: false }, completed: false };
}

export function stepSeikkaFlight(previous, input = {}, deltaSeconds = 1 / 60) {
  if (!previous || previous.version !== 1 || !vector(previous.position) ||
      !finite(previous.heading) || !finite(previous.speed) ||
      !finite(previous.verticalSpeed) || !finite(previous.groundY)) throw new TypeError("Invalid Seikka flight state");
  if (!finite(deltaSeconds) || deltaSeconds < 0) throw new RangeError("deltaSeconds must be non-negative");
  const dt = clamp(deltaSeconds, 0, 0.05);
  const throttle = clamp(finite(input.throttle) ? input.throttle : 0, -1, 1);
  const turn = clamp(finite(input.turn) ? input.turn : 0, -1, 1);
  const lift = clamp(finite(input.lift) ? input.lift : 0, -1, 1);
  const takeoff = input.takeoff === true, land = input.land === true;
  const state = { ...previous, position: previous.position.slice(), lesson: { ...previous.lesson } };

  if (state.phase === "grounded") {
    state.speed = clamp(state.speed + throttle * 3.2 * dt, 0, SEIKKA_FLIGHT01.maxSpeed);
    state.position[1] = state.groundY; state.verticalSpeed = 0; state.pitch = 0;
    if (takeoff && state.speed >= SEIKKA_FLIGHT01.takeoffSpeed) {
      state.phase = "airborne"; state.verticalSpeed = 1.15; state.lesson.takeoff = true;
    }
  } else {
    state.flightSeconds += dt;
    const headingChange = turn * 1.05 * clamp(state.speed / 3, 0.25, 1.5) * dt;
    state.heading += headingChange; state.totalTurn += Math.abs(headingChange);
    state.speed = clamp(state.speed + throttle * 2 * dt - 0.12 * dt, 0, SEIKKA_FLIGHT01.maxSpeed);
    state.pitch = lift;
    state.verticalSpeed = clamp(state.verticalSpeed + (lift * 3.1 - (land ? 2.35 : 1.35)) * dt, -4.5, 4.5);
    state.position[0] += Math.sin(state.heading) * state.speed * dt;
    state.position[2] -= Math.cos(state.heading) * state.speed * dt;
    state.position[1] = clamp(state.position[1] + state.verticalSpeed * dt,
      state.groundY, state.groundY + SEIKKA_FLIGHT01.maxAltitude);
    if (state.position[1] >= state.groundY + 1.2) state.lesson.climb = true;
    if (state.totalTurn >= 0.7) state.lesson.turn = true;
    if (land && state.position[1] <= state.groundY + 0.04 && state.verticalSpeed <= 0) {
      state.position[1] = state.groundY; state.verticalSpeed = 0; state.phase = "grounded";
      state.speed = Math.min(state.speed, 1.2); state.lesson.land = true;
    }
  }
  state.completed = Object.values(state.lesson).every(Boolean);
  return state;
}
