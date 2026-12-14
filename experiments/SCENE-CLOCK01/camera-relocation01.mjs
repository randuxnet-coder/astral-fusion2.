// CAMERA-RELOCATE01: move the free camera to a picked map X/Z location.
// Preserve camera height, orientation, distance and zoom. No scene objects move.
const valid3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

export function relocateCameraPose(pose, pickedPoint) {
  if (!pose || typeof pose !== "object" ||
      ![pose.yaw, pose.pitch, pose.roll ?? 0, pose.distance, pose.zoom].every(Number.isFinite) ||
      !valid3(pose.focus) ||
      !(Array.isArray(pickedPoint) && (pickedPoint.length === 2 || valid3(pickedPoint))) ||
      !pickedPoint.every(Number.isFinite) ||
      pose.distance <= 0 || pose.zoom <= 0) return null;

  const yaw = pose.yaw;
  const pitch = pose.pitch;
  const roll = pose.roll ?? 0;
  const back = [
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch)
  ];
  const currentEye = valid3(pose.eye)
    ? pose.eye.slice()
    : pose.focus.map((value, index) => value + back[index] * pose.distance);
  const x = pickedPoint[0];
  const z = pickedPoint.length === 2 ? pickedPoint[1] : pickedPoint[2];
  const nextEye = [x, currentEye[1], z];
  const nextFocus = nextEye.map((value, index) => value - back[index] * pose.distance);

  return {
    ...pose,
    yaw,
    pitch,
    roll,
    focus: nextFocus,
    distance: pose.distance,
    zoom: pose.zoom,
    travel: true,
    eye: nextEye
  };
}
