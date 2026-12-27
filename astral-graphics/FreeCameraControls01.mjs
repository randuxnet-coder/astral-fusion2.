/**
 * Todellinen vapaa 3D-kamera Senaatintorin karttapohjalle.
 * Kamera on FreeCamera: oma sijainti + oma suunta, ei orbit-kohdetta.
 *
 * 1 sormi = suunta paikallaan; 2 sormea = vaakasiirto + maailman Y;
 * sormien väli = fyysinen liike katsesuuntaan.
 */
export const FREE_CAMERA_ROTATION_LIMIT = Math.PI / 2 - 0.01;

export function freeCameraPanScale(cameraHeight, viewportHeight) {
  const altitude = Number.isFinite(cameraHeight) ? Math.abs(cameraHeight) : 0;
  const h = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 800;
  return Math.max(0.01, Math.min(0.12, Math.max(1, altitude) * 0.0015)) * (800 / h);
}

export function freeCameraPanDelta(right, dx, dy, scale) {
  const horizontalLength = Math.hypot(right.x, right.z) || 1;
  return {
    x: (right.x / horizontalLength) * dx * scale,
    y: -dy * scale,
    z: (right.z / horizontalLength) * dx * scale,
  };
}

export function freeCameraDollyDelta(forward, previousDistance, nextDistance, cameraHeight) {
  if (![previousDistance, nextDistance].every(Number.isFinite)
      || previousDistance <= 0 || nextDistance <= 0) return { x: 0, y: 0, z: 0 };
  const scale = Math.max(2, Math.abs(Number.isFinite(cameraHeight) ? cameraHeight : 0)) * 0.35;
  const amount = Math.max(-scale * 0.7, Math.min(scale * 0.7,
    Math.log(nextDistance / previousDistance) * scale));
  return { x: forward.x * amount, y: forward.y * amount, z: forward.z * amount };
}

export function freeCameraRotateInPlace(camera, dx, dy, sensitivity = 0.0045) {
  // FreeCamera rotation is orientation only. Position is never readjusted
  // around a target; no target exists in this camera model.
  camera.rotation.y -= dx * sensitivity;
  camera.rotation.x = Math.max(-FREE_CAMERA_ROTATION_LIMIT,
    Math.min(FREE_CAMERA_ROTATION_LIMIT, camera.rotation.x + dy * sensitivity));
  // Force Babylon to rebuild the view/world matrices before the next
  // pan or dolly reads camera-right/forward from the new orientation.
  camera.getViewMatrix?.(true);
}

export function createFreeCameraControls({ canvas, camera, Babylon, rotationSensitivity = 0.0045 }) {
  if (!canvas || !camera?.position || !camera?.rotation || !Babylon?.Vector3) {
    throw new TypeError("Vapaan kameran canvas, FreeCamera ja Babylon tarvitaan.");
  }

  camera.detachControl?.();
  camera.inertia = 0;
  const previousTouchAction = canvas.style?.touchAction ?? "";
  if (canvas.style) canvas.style.touchAction = "none";

  const pointers = new Map();
  let gesture = null;
  let disposed = false;

  function snapshot() {
    const active = [...pointers.values()].slice(0, 2);
    if (active.length === 1) return { count: 1, x: active[0].x, y: active[0].y };
    if (active.length === 2) {
      const [a, b] = active;
      return {
        count: 2,
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        height: camera.position.y,
      };
    }
    return null;
  }

  function rebase() { gesture = snapshot(); }

  function onPointerDown(event) {
    if (disposed || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { canvas.setPointerCapture?.(event.pointerId); } catch { /* pointer voi päättyä ikkunan ulkopuolella */ }
    rebase();
  }

  function onPointerMove(event) {
    if (disposed || !pointers.has(event.pointerId)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = snapshot();
    const previous = gesture;
    if (!next || !previous || next.count !== previous.count) {
      gesture = next;
      return;
    }

    if (next.count === 1) {
      freeCameraRotateInPlace(camera, next.x - previous.x, next.y - previous.y, rotationSensitivity);
    } else {
      const dx = next.x - previous.x;
      const dy = next.y - previous.y;
      const right = camera.getDirection(new Babylon.Vector3(1, 0, 0));
      const pan = freeCameraPanDelta(right, dx, dy,
        freeCameraPanScale(previous.height, canvas.clientHeight || canvas.height));
      camera.position.addInPlace(new Babylon.Vector3(pan.x, pan.y, pan.z));

      // Pinch käyttää vain sormien välimatkaa. Keskipisteen liike ei
      // vaikuta dollyyn, eikä dolly muuta suuntaa tai pan-siirtoa.
      const forward = camera.getDirection(new Babylon.Vector3(0, 0, -1));
      const dolly = freeCameraDollyDelta(forward, previous.distance, next.distance, previous.height);
      camera.position.addInPlace(new Babylon.Vector3(dolly.x, dolly.y, dolly.z));
    }
    // Pidä eleen alussa mitattu korkeus vakiona koko kahden sormen
    // vedon ajan: pystysiirto ei saa kiihdyttää pan- eikä zoom-nopeutta.
    gesture = next.count === 2 ? { ...next, height: previous.height } : next;
  }

  function onPointerEnd(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    rebase(); // sormimäärän muutos aloittaa uuden eleen ilman hyppyä
  }

  function onWheel(event) {
    event.preventDefault();
    const forward = camera.getDirection(new Babylon.Vector3(0, 0, -1));
    const scale = Math.max(2, Math.abs(camera.position.y)) * 0.0015;
    const amount = Math.max(-20, Math.min(20, event.deltaY * scale));
    camera.position.addInPlace(forward.scale(-amount));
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
