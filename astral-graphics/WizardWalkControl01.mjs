// Taikuri 3.0 — puhdas kävelysyötteen lukija.
// Ei DOMia, kameraa, Babylon-oliota eikä pelitilan muutoksia.
// Kaikki lähteet (näppäimet ja yksi kosketusosoitin) tuottavat yhden suunnan.

const clamp = (n, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n));
const normalize = (x, z) => {
  const length = Math.hypot(x, z);
  return length > 1e-9 ? { x: x / length, z: z / length } : { x: 0, z: 0 };
};

export function createWizardWalkControl({ response = (m) => m } = {}) {
  const keys = new Set();
  let pointerId = null;
  let stickX = 0;
  let stickY = 0;

  function keyDown(code) {
    if (typeof code !== "string" || !code) return false;
    keys.add(code);
    return true;
  }
  function keyUp(code) { return keys.delete(code); }

  function pointerDown(id) {
    if (!Number.isInteger(id) || pointerId !== null) return false;
    pointerId = id;
    stickX = 0;
    stickY = 0;
    return true;
  }
  function pointerMove(id, x, y) {
    if (id !== pointerId || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const magnitude = Math.hypot(x, y);
    const scale = magnitude > 1 ? 1 / magnitude : 1;
    stickX = x * scale;
    stickY = y * scale;
    return true;
  }
  function pointerUp(id) {
    if (pointerId === null || (id != null && id !== pointerId)) return false;
    pointerId = null;
    stickX = 0;
    stickY = 0;
    return true;
  }
  function reset() {
    keys.clear();
    pointerUp();
  }

  function readAxes() {
    const keyForward = Number(keys.has("KeyW") || keys.has("ArrowUp"))
      - Number(keys.has("KeyS") || keys.has("ArrowDown"));
    const keyRight = Number(keys.has("KeyD") || keys.has("ArrowRight"))
      - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    const magnitude = Math.hypot(stickX, stickY);
    const curved = magnitude > 0 ? clamp(response(magnitude), 0, 1) / magnitude : 0;
    const y = keyForward - stickY * curved;
    const x = keyRight + stickX * curved;
    const active = keyForward !== 0 || keyRight !== 0 || pointerId !== null;
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight")
      || (pointerId !== null && magnitude >= 0.9);
    return { x, y, active, run };
  }

  function read(camera) {
    const forward = normalize(camera?.forward?.x ?? 0, camera?.forward?.z ?? 0);
    const right = normalize(camera?.right?.x ?? 0, camera?.right?.z ?? 0);
    const axes = readAxes();
    const rawX = forward.x * axes.y + right.x * axes.x;
    const rawZ = forward.z * axes.y + right.z * axes.x;
    const moveLength = Math.hypot(rawX, rawZ);
    const scale = moveLength > 1 ? 1 / moveLength : 1;
    const move = { x: rawX * scale, z: rawZ * scale };
    return { move, active: axes.active, run: axes.run };
  }

  return {
    keys, keyDown, keyUp, pointerDown, pointerMove, pointerUp, reset, read, readAxes,
    getState: () => ({ pointerId, x: stickX, y: stickY, keys: [...keys].sort() }),
  };
}
