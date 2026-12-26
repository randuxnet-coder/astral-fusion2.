// One authoritative input layer for the Senaatintori playable character.
// Inputs are sampled once per simulation tick; renderers never own input state.
const clamp = (value, min = -1, max = 1) => Math.max(min, Math.min(max, value));
const length2 = (x, y) => Math.hypot(x, y);

export function createKarttapohjaControl({ joystickResponse = (m) => m } = {}) {
  const keys = new Set();
  const joystick = { pointerId: null, x: 0, y: 0, basis: null };

  function setKey(code, down) {
    if (!code) return;
    if (down) keys.add(code);
    else keys.delete(code);
  }

  function beginJoystick(pointerId, basis) {
    if (joystick.pointerId !== null) return false;
    if (!Number.isFinite(pointerId) || !basis?.forward || !basis?.right) return false;
    joystick.pointerId = pointerId;
    joystick.basis = {
      forward: normalize2(basis.forward.x, basis.forward.z),
      right: normalize2(basis.right.x, basis.right.z),
    };
    return true;
  }

  function updateJoystick(pointerId, x, y) {
    if (pointerId !== joystick.pointerId) return false;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const magnitude = length2(x, y);
    const scale = magnitude > 1 ? 1 / magnitude : 1;
    joystick.x = x * scale;
    joystick.y = y * scale;
    return true;
  }

  function endJoystick(pointerId) {
    if (joystick.pointerId === null || (pointerId != null && pointerId !== joystick.pointerId)) return false;
    joystick.pointerId = null;
    joystick.x = 0;
    joystick.y = 0;
    joystick.basis = null;
    return true;
  }

  function reset() {
    keys.clear();
    endJoystick();
  }

  function readJoystick() {
    const magnitude = length2(joystick.x, joystick.y);
    if (magnitude <= 0) return { x: 0, y: 0 };
    const response = clamp(joystickResponse(magnitude), 0, 1);
    const scale = response / magnitude;
    return { x: joystick.x * scale, y: joystick.y * scale };
  }

  function readWalk({ forward, right }) {
    const f = normalize2(forward?.x, forward?.z);
    const r = normalize2(right?.x, right?.z);
    let keyX = 0;
    let keyY = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) keyY += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) keyY -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) keyX += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) keyX -= 1;
    const j = readJoystick();
    const basis = joystick.basis || { forward: f, right: r };
    let x = f.x * keyY + r.x * keyX + basis.forward.x * -j.y + basis.right.x * j.x;
    let z = f.z * keyY + r.z * keyX + basis.forward.z * -j.y + basis.right.z * j.x;
    const magnitude = length2(x, z);
    if (magnitude > 1) { x /= magnitude; z /= magnitude; }
    const manual = keyX !== 0 || keyY !== 0 || joystick.pointerId !== null;
    return {
      move: { x, z },
      manual,
      run: keys.has("ShiftLeft") || keys.has("ShiftRight")
        || (joystick.pointerId !== null && length2(j.x, j.y) > 0.9),
    };
  }

  function readAxis({ positiveKeys = [], negativeKeys = [], joystick = 0, extra = 0 } = {}) {
    let value = extra;
    for (const code of positiveKeys) if (keys.has(code)) value += 1;
    for (const code of negativeKeys) if (keys.has(code)) value -= 1;
    const j = readJoystick();
    value += joystick === "x" ? j.x : joystick === "y" ? j.y : joystick === "-y" ? -j.y : 0;
    return clamp(value);
  }

  function readDrive({ brake = false } = {}) {
    const j = readJoystick();
    let throttle = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0)
      - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - j.y;
    let steer = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0)
      - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + j.x;
    const magnitude = Math.max(1, Math.abs(throttle), Math.abs(steer));
    throttle = clamp(throttle / magnitude);
    steer = clamp(steer / magnitude);
    return { throttle, steer, brake: !!brake || keys.has("Space") };
  }

  return {
    keys,
    setKey,
    beginJoystick,
    updateJoystick,
    endJoystick,
    readJoystick,
    readWalk,
    readAxis,
    readDrive,
    reset,
    getJoystickState: () => ({ active: joystick.pointerId !== null, pointerId: joystick.pointerId, x: joystick.x, y: joystick.y, basisSet: !!joystick.basis }),
  };
}

function normalize2(x, z) {
  const a = Number.isFinite(x) ? x : 0;
  const b = Number.isFinite(z) ? z : 0;
  const magnitude = length2(a, b) || 1;
  return { x: a / magnitude, z: b / magnitude };
}
