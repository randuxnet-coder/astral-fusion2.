const ORDER = ["low", "medium", "high"];
const PROFILES = Object.freeze({
  low: Object.freeze({ tier: "low", updatesPerSecond: 6, hardwareScalingLevel: 1.5 }),
  medium: Object.freeze({ tier: "medium", updatesPerSecond: 10, hardwareScalingLevel: 1.2 }),
  high: Object.freeze({ tier: "high", updatesPerSecond: 12, hardwareScalingLevel: 1 }),
});

/** Small hysteresis controller: reduce render resolution and pose work under sustained load. */
export function createDragonPerformanceGovernor({
  engine,
  initialQuality = "medium",
  onQualityChange = () => {},
  sampleWindowSeconds = 2,
} = {}) {
  if (!engine) throw new TypeError("Dragon performance governor requires an engine.");
  if (!PROFILES[initialQuality]) throw new TypeError("Unknown initial dragon quality tier.");
  if (typeof onQualityChange !== "function") throw new TypeError("onQualityChange must be a function.");
  if (!Number.isFinite(sampleWindowSeconds) || sampleWindowSeconds <= 0) {
    throw new TypeError("sampleWindowSeconds must be positive.");
  }

  let tier = initialQuality;
  let elapsed = 0, fpsTotal = 0, samples = 0;
  let lowWindows = 0, highWindows = 0;
  let disposed = false;

  function apply(next, averageFps = null) {
    if (next === tier || disposed) return false;
    const previous = PROFILES[tier];
    tier = next;
    const current = PROFILES[tier];
    engine.setHardwareScalingLevel?.(current.hardwareScalingLevel);
    engine.resize?.();
    try { onQualityChange(current, previous, averageFps); } catch { /* telemetry must not break rendering */ }
    return true;
  }

  engine.setHardwareScalingLevel?.(PROFILES[tier].hardwareScalingLevel);
  engine.resize?.();

  return Object.freeze({
    get profile() { return PROFILES[tier]; },
    observe(fps, deltaSeconds) {
      if (disposed || !Number.isFinite(fps) || fps < 0 ||
          !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
      elapsed += Math.min(deltaSeconds, 0.1);
      fpsTotal += fps;
      samples += 1;
      if (elapsed + 1e-9 < sampleWindowSeconds) return false;
      const average = samples ? fpsTotal / samples : 0;
      elapsed = 0; fpsTotal = 0; samples = 0;

      if (average < 24) { lowWindows += 1; highWindows = 0; }
      else if (average > 48) { highWindows += 1; lowWindows = 0; }
      else { lowWindows = 0; highWindows = 0; }

      if (lowWindows >= 2 && tier !== "low") {
        lowWindows = 0;
        return apply(ORDER[Math.max(0, ORDER.indexOf(tier) - 1)], average);
      }
      if (highWindows >= 8 && tier !== "high") {
        highWindows = 0;
        return apply(ORDER[Math.min(2, ORDER.indexOf(tier) + 1)], average);
      }
      return false;
    },
    diagnostics: () => Object.freeze({ tier, elapsed, samples, lowWindows, highWindows, disposed }),
    dispose() { disposed = true; },
  });
}
