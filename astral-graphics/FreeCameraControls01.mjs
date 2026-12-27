/**
 * Vapaa 3D-kamera Senaatintorin karttapohjalle.
 *
 * Yksi osoitin: kierrä katselusuuntaa.
 * Kaksi osoitinta: siirrä kameraa sivulle ja maailman pystyakselilla;
 * sormien etäisyyden muutos tekee fyysisen dolly-liikkeen katsesuuntaan.
 * Kameran kohdetta ei sidota kartan pisteeseen eikä hahmoon.
 */

export const FREE_CAMERA_MIN_RADIUS = 0.25;
export const FREE_CAMERA_MAX_RADIUS = 100000;

export function freeCameraDollyRadius(radius, previousDistance, nextDistance) {
  if (![radius, previousDistance, nextDistance].every(Number.isFinite)
      || previousDistance <= 0 || nextDistance <= 0) return radius;
  return Math.max(FREE_CAMERA_MIN_RADIUS,
    Math.min(FREE_CAMERA_MAX_RADIUS, radius * previousDistance / nextDistance));
}

export function freeCameraRotateInPlace(camera, dx, dy, sensitivity = 0.0045) {
  const fixedPosition = camera.position.clone();
  camera.alpha -= dx * sensitivity;
  camera.beta = Math.max(0.001, Math.min(Math.PI - 0.001,
    camera.beta + dy * sensitivity));
  // ArcRotateCamera normally orbits its target. Recompute once, then
  // move the target by the same delta so the camera itself stays put.
  camera.getViewMatrix(true);
  camera.target.x += fixedPosition.x - camera.position.x;
  camera.target.y += fixedPosition.y - camera.position.y;
  camera.target.z += fixedPosition.z - camera.position.z;
  camera.getViewMatrix(true);
}

export function freeCameraPanScale(radius, viewportHeight) {
  const r = Number.isFinite(radius) ? Math.max(0, radius) : 0;
  const h = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 800;
  // Looginen etäisyysskaala: panorointi pysyy hallittavana myös
  // hyvin kaukaa katsottaessa eikä kasva lineaarisesti säteen mukana.
  return Math.max(0.008, Math.min(0.12, Math.log2(r + 1) * 0.012)) * (800 / h);
}

export function createFreeCameraControls({ canvas, camera, Babylon, rotationSensitivity = 0.0045 }) {
  if (!canvas || !camera || !Babylon?.Vector3) throw new TypeError("Vapaan kameran canvas, kamera ja Babylon tarvitaan.");

  camera.detachControl?.();
  camera.lowerRadiusLimit = FREE_CAMERA_MIN_RADIUS;
  camera.upperRadiusLimit = FREE_CAMERA_MAX_RADIUS;
  camera.lowerBetaLimit = 0.001;
  camera.upperBetaLimit = Math.PI - 0.001;
  camera.panningSensibility = 0;

  const previousTouchAction = canvas.style?.touchAction ?? "";
  if (canvas.style) canvas.style.touchAction = "none";

  const pointers = new Map();
  let gesture = null;
  let disposed = false;

  function snapshot() {
    const active = [...pointers.values()].slice(0, 2);
    if (active.length === 1) return { count: 1, x: active[0].x, y: active[0].y };
    if (active.length >= 2) {
      const [a, b] = active;
      return {
        count: 2,
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      };
    }
    return null;
  }

  function rebase() { gesture = snapshot(); }

  function onPointerDown(event) {
    if (disposed) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { canvas.setPointerCapture?.(event.pointerId); } catch { /* ikkunatason tapahtumat riittävät */ }
    rebase();
  }

  function onPointerMove(event) {
    if (disposed || !pointers.has(event.pointerId)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = snapshot();
    const prev = gesture;
    if (!next || !prev || next.count !== prev.count) { gesture = next; return; }

    if (next.count === 1) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      freeCameraRotateInPlace(camera, dx, dy, rotationSensitivity);
    } else {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const scale = freeCameraPanScale(camera.radius, canvas.clientHeight || canvas.height);
      const right = camera.getDirection(new Babylon.Vector3(1, 0, 0));
      const length = Math.hypot(right.x, right.y, right.z) || 1;
      const rx = right.x / length, ry = right.y / length, rz = right.z / length;
      // Sormien yhteinen veto siirtää kameraa: vaakaan kameran
      // oikean akselin suuntaan, pystysuuntaan maailman Y-akselilla.
      const moveRight = dx * scale;
      const moveUp = -dy * scale;
      camera.target.x += rx * moveRight;
      camera.target.y += moveUp + ry * moveRight;
      camera.target.z += rz * moveRight;
      // Sormien välin muutos on fyysinen dolly, ei FOV-zoom.
      camera.radius = freeCameraDollyRadius(camera.radius, prev.distance, next.distance);
    }
    gesture = next;
  }

  function onPointerEnd(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    rebase(); // eleen vaihtuessa ei synny hyppyä
  }

  function onWheel(event) {
    event.preventDefault();
    const factor = Math.exp(Math.max(-2, Math.min(2, event.deltaY * 0.001)));
    camera.radius = Math.max(FREE_CAMERA_MIN_RADIUS,
      Math.min(FREE_CAMERA_MAX_RADIUS, camera.radius * factor));
  }

  canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
  canvas.addEventListener("pointermove", onPointerMove, { passive: false });
  canvas.addEventListener("pointerup", onPointerEnd);
  canvas.addEventListener("pointercancel", onPointerEnd);
  canvas.addEventListener("lostpointercapture", onPointerEnd);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      canvas.removeEventListener("lostpointercapture", onPointerEnd);
      canvas.removeEventListener("wheel", onWheel);
      if (canvas.style) canvas.style.touchAction = previousTouchAction;
      pointers.clear();
      gesture = null;
    },
    resetGesture: rebase,
  };
}
