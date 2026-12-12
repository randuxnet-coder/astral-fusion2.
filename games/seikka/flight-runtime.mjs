/**
 * Seikka Flight Runtime 01 — binds the existing flight-training model to the
 * existing Liitutaulu dragon actor and free-orbit 3D camera.
 */
import { createFlightState, stepFlight } from "./flight-training.mjs";
import { createWaypointNavigator } from "./waypoint-nav01.mjs";

const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/**
 * SEIKKA-START-CAMERA01 (Mika 2026-12-11: "Nosta ensin aloitus
 * kuvakulma yläviistoon"): the game used to start in follow mode,
 * whose shared-camera pose sits 0.46 behind the dragon's eyes and
 * only 0.13 above them (02cz-3d.js d14CameraOnFrame), so the
 * translucent horns/head filled the screen and the field was hidden
 * behind the head. The start view is now the free upper-diagonal
 * overview that frameUfo already frames (yaw -0.32, pitch 0.30 rad
 * above the focus, distance fitted to the home + crystal points):
 * the whole dragon is visible against the field. Seuraa/Silmistä
 * stay one tap away in the camera box, the head-alpha rule still
 * applies only in follow, and returning to Vapaa restores this
 * saved free pose (d14SavedFreeCamera). The shared camera API has
 * no pitch setter, so a steeper pitch than frameUfo's 0.30 would
 * need a board-side change in 02cz-3d.js — deliberately not done
 * here.
 */
export const SEIKKA_START_CAMERA_MODE = "free";
export const SEIKKA_START_CAMERA_YAW = -.32;
export const SEIKKA_START_CAMERA_PITCH = .30;

/**
 * SEIKKA-START-CAMERA07 (portrait round 5, 2026-12-12): the occluder
 * is proven, and it is NOT fixed by raising the camera angle.
 *
 * The device diag (mode=free dist=30/30 focus=-0.8,2.37,2.8) put the
 * dragon centre at [0,-0.13,4], screen (208,506), in frame — yet only
 * a small green sliver showed behind a grey wall. Ray-tracing the
 * real field geometry (buildSeikkaField01Geometry, scope "preview")
 * from the portrait eye [8.22,11.24,30.0] proves the sight line to
 * the dragon centre hits "Taivas · sokkelon seinä south-arc–
 * sun-court · vasen sivu": the east maze wall (x 0.98–1.22, z 1.9–
 * 12.1, y 1.37–2.82) of the raised walkway the dragon's home sits
 * under. The dragon lives in the slot under that walkway (walkway
 * bottom y ~1.2–1.8, wall bottom y ~1.4): from the south-east the
 * only open sight line threads UNDER the wall and the walkway.
 *
 * Raising the pitch makes it worse, measured on the dragon's real
 * bounding box (dragon-d01.js, rotated: x ±0.58, y -0.40…+0.61,
 * z -0.90…+0.96 around the centre; 28 sample points): yaw -.32,
 * pitch .30 shows 7/28, pitch .45 shows 4/28, pitch .60 shows
 * 0/28 — the steeper ray first grazes the wall top, then hits the
 * walkway top face. Changing yaw alone does not help either: yaw 0
 * looks straight down the corridor into the walkway top (0/28),
 * and yaw +.5…+.9 does show the dragon (21–28/28) but pushes the
 * azure crystal off the left edge (ndc x -2.3…-3.0).
 *
 * The working pose is FLATTER and slightly more easterly: yaw -.45,
 * pitch .09 shows 28/28 of the bounding box (25/28 with the box
 * inflated 0.15 for tube width), dragon ndc (0.05,-0.29) lower-
 * centre at ~11% height, azure crystal ndc (-0.29,0.27) upper-left.
 * Portrait only; landscape keeps the proven yaw -.32 / pitch .30.
 * frameUfo takes the orientation as its optional second argument
 * (02cz-3d.js CAMERA07); without it the old pose is unchanged.
 */
export const SEIKKA_START_PORTRAIT_YAW = -.45;
export const SEIKKA_START_PORTRAIT_PITCH = .09;

/**
 * SEIKKA-START-CAMERA02 (portrait fix): frameUfo fits ALL frame
 * points inside |ndc x| <= .78, |ndc y| <= .66 by pushing the eye
 * back (x1.18 per step). The board projection divides x by the
 * canvas aspect, so on a portrait phone (886x1920, aspect .46) the
 * wide home + crystals field (24 x 20 units) forced the distance
 * from 25.6 to ~96.3: the field collapsed into a horizontal strip
 * in the middle third of the screen and the dragon shrank to ~3.6%
 * of the screen height, indistinguishable. Landscape (aspect 1.78)
 * fits at ~35.7 and was verified good, so it keeps the original
 * points untouched.
 *
 * In portrait the start framing therefore anchors on the dragon's
 * home point (framePoints[0]) instead of the whole field: focus
 * lifted 2.5 above home and nudged toward the field, distance 30 —
 * the dragon sits lower-centre at ~11% of screen height (same
 * apparent size as landscape), the nearest (azure) crystal stays in
 * frame upper-left, and the terrain fills the tall screen. Violet
 * and gold fall outside the narrow horizontal field; the map shows
 * them. The pose is handed to frameUfo as two points on the view
 * axis through the focus: frameUfo derives focus from the points'
 * bounding-box centre and distance from max(3.6, diagonal * .8),
 * and axis points project to screen centre, so its fit loop keeps
 * exactly this focus and distance without a board-side change.
 */
export const SEIKKA_START_PORTRAIT_DISTANCE = 30;
const SEIKKA_START_PORTRAIT_FOCUS_OFFSET = [-.8, 2.5, -1.2];

/**
 * SEIKKA-START-CAMERA03 (portrait round 2, proven in production):
 * CAMERA02 anchored the portrait framing on the logical home point,
 * but the dragon was not rendered there. astralInsertDragon places
 * the dragon beside existing geometry (dx = scene xmax + 1.13); boot
 * installed the Taivas field first (xmax 22.75), so the actor origin
 * landed at x ~23.79 while home/spawn is x 0. The pilot asks the
 * AnimationBridge for offset spawn - origin = [-23.79, -0.18, 3.99],
 * but the board's placement() clamps every position component to
 * +/-12, so the dragon actually rendered at x ~11.79. Projected with
 * the CAMERA02 pose that is ndc x ~3.10 in portrait (far off-screen
 * right, invisible) and (0.30, -0.87) in landscape (small at the
 * bottom edge — exactly what the desktop test saw). Boot now starts
 * the flight runtime (inserting the dragon) before the field
 * geometry so the origin lands near home and the offset fits the
 * clamp; as a safety net the portrait framing anchors on the
 * rendered centre computed here, so a pre-populated scene can never
 * hide the dragon off-screen again.
 */
export const SEIKKA_PLACEMENT_LIMIT = 12;
export function seikkaRenderedDragonCenter(origin, spawnPosition) {
  if (!finitePoint(origin) || !finitePoint(spawnPosition)) return null;
  return origin.map((v, i) =>
    v + clamp(spawnPosition[i] - v, -SEIKKA_PLACEMENT_LIMIT, SEIKKA_PLACEMENT_LIMIT));
}

/**
 * SEIKKA-DRAGON-DIAG06 (2026-12-12): the device portrait test proved
 * the camera innocent — diag mode=free dist=30/30 focus=-0.8,2.37,2.8
 * match=true crop=false — yet the dragon was not visible at lower
 * centre, and the game started mid-flight (Nopeus 6.0, Kaasu 70%,
 * Korkeus 4.7, Nousu) while a fresh profile starts grounded
 * (0.0/0%/0.0, Kiihdytys). The focus value itself proves the
 * rendered centre: focus = renderedCentre + [-0.8, 2.5, -1.2], so
 * renderedCentre was exactly the spawn [0, -0.13, 4]; mirroring the
 * board's projectEndpoint for that point gives screen (208, 506) of
 * 384x776, ndc (0.084, -0.305), ~11% tall — in frame, where the
 * tester saw dark water. So position and camera are exonerated and
 * the remaining question is drawing/visibility plus why the flight
 * state starts airborne. This record (and the dragon snapshot below)
 * answers both on the device instead of by guessing: install source
 * (fresh vs reused existing runtime), whether the dragon actor
 * already existed in the saved scene, its origin, and the live
 * logical/rendered/projected position with flight and input source.
 * Kaasu 70% is the waypoint navigator's fingerprint (throttle 0.7
 * at distance 4-10); a waypoint can only be active if this runtime
 * was reused with one, or the map set one — the snapshot records
 * which, at install and on every tick.
 */
let lastSeikkaInstallRecord = null;
const recordSeikkaInstall = record => {
  lastSeikkaInstallRecord = record;
  return record;
};

const startBackwards = (yaw = SEIKKA_START_CAMERA_YAW, pitch = SEIKKA_START_CAMERA_PITCH) => [
  -Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  Math.cos(yaw) * Math.cos(pitch)
];
const validFramePoints = framePoints =>
  Array.isArray(framePoints) && framePoints.length > 0 &&
  framePoints.every(finitePoint);
const isPortraitAspect = aspect => Number.isFinite(aspect) && aspect > 0 && aspect < 1;
// CAMERA07: portrait uses the flat easterly orientation that threads
// the slot under the maze wall and walkway; landscape (or unknown
// aspect) uses no override, so frameUfo keeps its proven pose.
export function seikkaStartOrientation(aspect) {
  return isPortraitAspect(aspect)
    ? Object.freeze({ yaw: SEIKKA_START_PORTRAIT_YAW, pitch: SEIKKA_START_PORTRAIT_PITCH })
    : null;
}

/**
 * The points to hand frameUfo for the start framing at a canvas
 * aspect (width / height). Landscape or unknown aspect returns the
 * original points; portrait returns the view-axis pair described
 * above. Invalid input returns the input unchanged so frameUfo's
 * own validation still decides.
 */
export function seikkaStartFramePoints(framePoints, aspect, anchorPoint) {
  if (!validFramePoints(framePoints) || !isPortraitAspect(aspect)) {
    return Array.isArray(framePoints) ? framePoints.map(p => p?.slice?.() ?? p) : framePoints;
  }
  const home = finitePoint(anchorPoint) ? anchorPoint : framePoints[0];
  const focus = home.map((v, i) => v + SEIKKA_START_PORTRAIT_FOCUS_OFFSET[i]);
  // CAMERA07: the axis points must lie on the portrait view axis,
  // or frameUfo's fit loop reads them off-axis and pushes the eye
  // out. They are built with the portrait orientation.
  const backwards = startBackwards(SEIKKA_START_PORTRAIT_YAW, SEIKKA_START_PORTRAIT_PITCH);
  // diagonal = 2 * half, distance = diagonal * .8  =>  half = distance / 1.6
  const half = SEIKKA_START_PORTRAIT_DISTANCE / 1.6;
  return [
    focus.map((v, i) => v - backwards[i] * half),
    focus.map((v, i) => v + backwards[i] * half)
  ];
}

/**
 * The start pose frameUfo derives from the frame points, before its
 * fit-expansion loop (which only moves the eye farther out and
 * higher along the same diagonal; in portrait the axis points keep
 * it from expanding at all). Mirrors the shared camera's
 * eye(focus, yaw, pitch, distance) contract so tests can assert the
 * raised angle without a browser.
 */
export function seikkaStartCameraPose(framePoints, aspect, anchorPoint) {
  if (!validFramePoints(framePoints)) return null;
  const portrait = isPortraitAspect(aspect);
  const yaw = portrait ? SEIKKA_START_PORTRAIT_YAW : SEIKKA_START_CAMERA_YAW;
  const pitch = portrait ? SEIKKA_START_PORTRAIT_PITCH : SEIKKA_START_CAMERA_PITCH;
  const backwards = startBackwards(yaw, pitch);
  let focus, distance;
  if (portrait) {
    const home = finitePoint(anchorPoint) ? anchorPoint : framePoints[0];
    focus = home.map((v, i) => v + SEIKKA_START_PORTRAIT_FOCUS_OFFSET[i]);
    distance = SEIKKA_START_PORTRAIT_DISTANCE;
  } else {
    const lo = [0, 1, 2].map(i => Math.min(...framePoints.map(p => p[i])));
    const hi = [0, 1, 2].map(i => Math.max(...framePoints.map(p => p[i])));
    focus = lo.map((v, i) => (v + hi[i]) / 2);
    distance = Math.max(3.6, Math.hypot(...hi.map((v, i) => v - lo[i])) * .8);
  }
  const eye = focus.map((v, i) => v + backwards[i] * distance);
  return Object.freeze({
    mode: SEIKKA_START_CAMERA_MODE,
    yaw,
    pitch,
    focus, distance, eye
  });
}

export function createSeikkaFlightPilot({bridge,camera,actorId,origin,spawnPosition=origin,framePoints=[spawnPosition],startOrientation=null}){
 if(!bridge?.animate||!bridge?.actorCenter||!camera?.frameUfo||
    typeof actorId!=="string"||!finitePoint(origin)||!finitePoint(spawnPosition)||
    !Array.isArray(framePoints)||!framePoints.every(finitePoint)){
  throw new TypeError("Seikka flight needs the shared actor, animation and free-camera APIs");
 }
 const start=origin.slice(),spawn=spawnPosition.slice(),framing=framePoints.map(p=>p.slice());
 let state=createFlightState(spawn,0);
 function update(input={},deltaSeconds=1/60,elapsed=0){
  state=stepFlight(state,input,deltaSeconds);
  const seconds=Math.max(0,Number.isFinite(elapsed)?elapsed:0),airborne=state.airborne;
  const phase=2*Math.PI*seconds/1.25,localDrift=airborne?.08*Math.min(seconds,30)*.45:0,bob=airborne?.09*Math.sin(phase):0;
  const yawRadians=-Math.PI/2-state.yaw;
  const drift=[localDrift*Math.cos(yawRadians),bob,-localDrift*Math.sin(yawRadians)];
  const position=state.position.map((v,i)=>v-start[i]-drift[i]);
  const entry={id:actorId,clip:airborne?"fly":"idle",start:0,position,rotation:[0,-90-state.yaw*180/Math.PI,0]};
  const rendered=bridge.animate([entry],seconds,null,seconds);
  return {state:{...state,position:state.position.slice()},rendered};
 }
 function reset(){
  state=createFlightState(spawn,0);
  bridge.restore?.();
  // CAMERA07: a reset must restore the same start orientation the
  // install framed with, or a portrait restart falls back to the
  // wall-blocked pitch .30.
  camera.frameUfo(framing,startOrientation);
  return state;
 }
 function status(){return {actorId,state:{...state,position:state.position.slice()}};}
 return Object.freeze({update,reset,status});
}

export const SEIKKA_FOLLOW_HEAD_ALPHA = .38;
const SEIKKA_HEAD_PART_SUFFIX = /-(skull|snout|jaw|horn[LR]|eye[LR]|tooth[LR][0-2])$/;

export function isSeikkaDragonHeadPart(part) {
  try {
    const sourceId = part?.sourceId;
    return part?.libraryModel === "astral-dragon-d01" &&
      typeof sourceId === "string" && SEIKKA_HEAD_PART_SUFFIX.test(sourceId);
  } catch {
    return false;
  }
}

/**
 * SEIKKA-HEAD-ALPHA07: in follow view (camera on the dragon's back) the
 * head must not cover the field. AstralSkin.polygons() emits faces
 * without an alpha field and 02cz-3d.js reads face.a into the vec4
 * vertex colour (blending is on), so the safe route is a polygons()
 * wrapper: it only stamps `a` on freshly generated head faces while
 * the camera mode is follow and the follow target is this dragon.
 * No stroke is added, removed, moved or mutated, so the
 * AnimationBridge cached indices and the v6 crystal-freeze fix are
 * untouched. buildGeometry() runs on every animation refresh, so the
 * alpha follows camera-mode switches on the next frame.
 *
 * SEIKKA-PERF08: this runs per part per geometry build on a phone, so
 * keep it allocation-light. Head-part classification is cached per part
 * object (WeakMap), the camera mode/target pair is read once per
 * synchronous geometry build (the board's status() rebuilds its actor
 * list on every call), and `a` is stamped directly on the faces:
 * xyz-skin.js polygons() builds a fresh array of fresh face objects on
 * every call, so no spread copies are needed and nothing persists into
 * the next frame.
 *
 * SEIKKA-CONTROL09: the v7/v8 spread copy ({...original, polygons})
 * silently dropped prototype methods, non-enumerable properties and
 * getters, and changed `this` for every other AstralSkin method. The
 * wrapper is now a child object whose prototype is the original skin:
 * property lookup, `in`, instanceof and getters keep working, and
 * every discovered method/accessor is forwarded bound to the original
 * so private state and `this` behave exactly as unwrapped. polygons()
 * itself can never throw into the draw path: a failing original call
 * yields no faces for that part, and any classification/view/alpha
 * failure returns the original faces untouched.
 */
export function createSeikkaHeadAlphaSkin(original, { getMode, getTarget, actorId, alpha = SEIKKA_FOLLOW_HEAD_ALPHA } = {}) {
  if (!original || (typeof original !== "object" && typeof original !== "function") ||
      typeof original.polygons !== "function") return original;
  const headPartCache = new WeakMap();
  const isHeadPart = part => {
    if (!part || typeof part !== "object") return false;
    try {
      let cached = headPartCache.get(part);
      if (cached === undefined) {
        cached = isSeikkaDragonHeadPart(part);
        headPartCache.set(part, cached);
      }
      return cached;
    } catch {
      return false;
    }
  };
  let cachedView = null;
  const viewState = () => {
    if (cachedView) return cachedView;
    let mode = null, target = null;
    try { mode = getMode?.(); } catch { mode = null; }
    if (mode === "follow") {
      try { target = getTarget?.(); } catch { target = null; }
    }
    cachedView = { mode, target };
    try { queueMicrotask(() => { cachedView = null; }); }
    catch { cachedView = null; }
    return cachedView;
  };
  const polygons = part => {
    let faces;
    try {
      faces = original.polygons(part);
    } catch {
      return [];
    }
    try {
      if (!Array.isArray(faces) || !faces.length || !isHeadPart(part)) return faces;
      const { mode, target } = viewState();
      if (mode !== "follow" || (target && actorId && target !== actorId)) return faces;
      // Validate every face before stamping any: a frozen or
      // non-writable face must leave the whole part untouched instead
      // of throwing halfway through the geometry build.
      for (const face of faces) {
        if (!face || (typeof face !== "object" && typeof face !== "function")) return faces;
        const descriptor = Object.getOwnPropertyDescriptor(face, "a");
        if (descriptor) {
          if ("value" in descriptor ? !descriptor.writable : !descriptor.set) return faces;
        } else if (!Object.isExtensible(face)) return faces;
      }
      for (const face of faces) face.a = alpha;
      return faces;
    } catch {
      return faces;
    }
  };
  const wrapped = Object.create(original);
  const forwarded = new Set(["polygons", "__seikkaHeadAlpha07"]);
  for (let level = original; level && level !== Object.prototype; level = Object.getPrototypeOf(level)) {
    let descriptors;
    try { descriptors = Object.getOwnPropertyDescriptors(level); }
    catch { break; }
    for (const key of Reflect.ownKeys(descriptors)) {
      if (forwarded.has(key) || key === "constructor") continue;
      forwarded.add(key);
      const descriptor = descriptors[key];
      try {
        if (typeof descriptor.value === "function") {
          Object.defineProperty(wrapped, key, {
            value: descriptor.value.bind(original),
            writable: true,
            enumerable: descriptor.enumerable,
            configurable: true
          });
        } else if (descriptor.get || descriptor.set) {
          Object.defineProperty(wrapped, key, {
            get: descriptor.get ? () => Reflect.get(original, key, original) : undefined,
            set: descriptor.set ? value => Reflect.set(original, key, value, original) : undefined,
            enumerable: descriptor.enumerable,
            configurable: true
          });
        }
      } catch { /* prototype lookup through the original still works */ }
    }
  }
  Object.defineProperties(wrapped, {
    polygons: { value: polygons, writable: true, enumerable: true, configurable: true },
    __seikkaHeadAlpha07: { value: true, writable: false, enumerable: false, configurable: true }
  });
  return Object.freeze(wrapped);
}

function installSeikkaHeadAlpha(windowRef, actorId) {
  let original;
  try { original = windowRef.AstralSkin; } catch { return null; }
  try {
    if (!original?.polygons || original.__seikkaHeadAlpha07) return null;
  } catch { return null; }
  const wrapped = createSeikkaHeadAlphaSkin(original, {
    actorId,
    getMode: () => windowRef.AstralViewModesD14A?.mode?.(),
    getTarget: () => windowRef.AstralViewModesD14A?.status?.()?.target
  });
  if (!wrapped || wrapped === original) return null;
  try { windowRef.AstralSkin = wrapped; } catch { return null; }
  try {
    if (windowRef.AstralSkin !== wrapped) return null;
  } catch { return null; }
  return () => {
    try {
      if (windowRef.AstralSkin === wrapped) windowRef.AstralSkin = original;
    } catch { /* leave wrapper: it is mode-gated and fail-safe */ }
  };
}

const boundedDiagnostic=(code,error)=>({
 code,
 message:String(error?.message||error||code).slice(0,160)
});

/**
 * SEIKKA-P0 (issue #69): installation is atomic from the caller's point
 * of view. Everything that can be checked is checked BEFORE any shared
 * state is touched (the old code enabled the camera, framed it, set
 * follow mode and wrapped AstralSkin before discovering the canvas was
 * missing, leaving those side effects behind on failure). Any failure
 * or throw after that rolls back the camera, view mode, head-alpha
 * wrapper, DOM nodes, listeners and the global handle. The one thing
 * with no removal API is an inserted dragon's strokes; insertion is
 * therefore the last preflight-gated mutation and a later failure
 * still restores the animation bridge to its un-animated state.
 * A stopped global instance never blocks a restart: it is dropped and
 * a fresh runtime is installed.
 */
export function installSeikkaFlightRuntime({windowRef=globalThis.window,documentRef=globalThis.document,questRuntime=null}={}){
 if(!windowRef||!documentRef)return {ok:false,reason:"browser-unavailable",diagnostic:boundedDiagnostic("browser-unavailable")};
 const existing=windowRef.AstralSeikkaFlightRuntime;
 if(existing){
  let existingStatus=null;
  try{existingStatus=existing.status?.();}catch{existingStatus=null;}
  if(existingStatus?.ok===true){
   // SEIKKA-DRAGON-DIAG06: boot reuses a live runtime (P0 finding 4
   // demands the old one never block a restart), but a reused runtime
   // keeps its pilot state and its waypoint. That is the only way a
   // game can start mid-flight with waypoint throttle (0.7) while
   // the crystal quest is fresh (boot always creates a new quest):
   // record the reuse so the device diagnostics show it instead of
   // the install looking like a fresh grounded start.
   recordSeikkaInstall({source:"reused",at:Date.now?.()??null,
    previous:lastSeikkaInstallRecord?{...lastSeikkaInstallRecord,previous:undefined}:null});
   return existingStatus;
  }
  try{delete windowRef.AstralSeikkaFlightRuntime;}catch{windowRef.AstralSeikkaFlightRuntime=undefined;}
 }
 const bridge=windowRef.AstralAnimationBridge,camera=windowRef.AstralCameraControlsD08e;
 if(!bridge?.entities||!bridge?.animate||!bridge?.actorCenter||!camera?.enable||!camera?.frameUfo)
  return {ok:false,reason:"shared-flight-runtime-unavailable",diagnostic:boundedDiagnostic("shared-flight-runtime-unavailable")};
 // --- preflight: no shared state is mutated in this block ---
 let framePoints=null;
 try{
  const canvas=documentRef.getElementById?.("astral-3d-canvas"),host=canvas?.parentElement;
  if(!host||typeof host.append!=="function"||typeof documentRef.createElement!=="function"||
     typeof documentRef.head?.append!=="function"||typeof documentRef.addEventListener!=="function"||
     typeof documentRef.removeEventListener!=="function"||typeof windowRef.addEventListener!=="function"||
     typeof windowRef.removeEventListener!=="function"||typeof windowRef.requestAnimationFrame!=="function")
   return {ok:false,reason:"flight-canvas-unavailable",diagnostic:boundedDiagnostic("flight-canvas-unavailable")};
  const ground=windowRef.AstralTerrainD14B?.sample?.(0,4);
  const spawnPosition=[0,(Number.isFinite(ground)?ground:-.57)+.40,4];
  framePoints=questRuntime?.framePoints?.()||[spawnPosition];
  if(!Array.isArray(framePoints)||!framePoints.length||!framePoints.every(finitePoint))
   return {ok:false,reason:"free-camera-frame-failed",diagnostic:boundedDiagnostic("free-camera-frame-failed")};
  const entities=bridge.entities();
  if(!Array.isArray(entities))
   return {ok:false,reason:"shared-flight-runtime-unavailable",diagnostic:boundedDiagnostic("shared-flight-runtime-unavailable")};
  if(!entities.some(item=>item?.dragon)&&typeof windowRef.astralInsertDragon!=="function")
   return {ok:false,reason:"dragon-insertion-failed",diagnostic:boundedDiagnostic("dragon-insertion-failed")};
 }catch(error){
  return {ok:false,reason:"flight-runtime-preflight-failed",diagnostic:boundedDiagnostic("flight-runtime-preflight-failed",error)};
 }
 let previousSkin,previousNavigation,previousMode;
 try{previousSkin=windowRef.AstralSkin;}catch{previousSkin=undefined;}
 try{previousNavigation=camera.status?.()?.navigation;}catch{previousNavigation=undefined;}
 try{previousMode=windowRef.AstralViewModesD14A?.mode?.();}catch{previousMode=undefined;}
 const rollback={mutated:false,cameraTouched:false,viewModeTouched:false,restoreHeadAlpha:null,cleanup:null};
 const rollbackInstall=()=>{
  try{rollback.cleanup?.(true);}catch{/* rollback continues */}
  try{
   const current=windowRef.AstralSeikkaFlightRuntime;
   if(current&&current!==existing){try{current.stop?.(true);}catch{/* already stopped */}}
   delete windowRef.AstralSeikkaFlightRuntime;
  }catch{try{windowRef.AstralSeikkaFlightRuntime=undefined;}catch{/* debug hook only */}}
  for(const id of ["seikka-flight-control-style","seikka-flight-hud","seikka-flight-stop","seikka-flight-stick","seikka-flight-actions"]){
   try{documentRef.getElementById?.(id)?.remove?.();}catch{/* node already gone */}
  }
  try{rollback.restoreHeadAlpha?.();}catch{/* wrapper is fail-safe */}
  try{
   if(windowRef.AstralSkin!==previousSkin){
    if(previousSkin===undefined)delete windowRef.AstralSkin;
    else windowRef.AstralSkin=previousSkin;
   }
  }catch{/* wrapper is mode-gated and fail-safe */}
  if(rollback.viewModeTouched&&typeof previousMode==="string"){
   try{windowRef.AstralViewModesD14A?.setMode?.(previousMode);}catch{/* overview stays */}
  }
  if(rollback.cameraTouched){
   try{camera.reset?.();}catch{/* camera state is best-effort */}
   try{camera.enable(previousNavigation===true);}catch{/* camera state is best-effort */}
  }
  if(rollback.mutated){try{bridge.restore?.();}catch{/* bridge already restored */}}
 };
 try{
  const result=installSeikkaFlightRuntimeNow({windowRef,documentRef,questRuntime,framePoints,rollback});
  if(!result?.ok){
   rollbackInstall();
   const reason=result?.reason||"flight-runtime-install-failed";
   return {ok:false,reason,diagnostic:result?.diagnostic||boundedDiagnostic(reason)};
  }
  return result;
 }catch(error){
  rollbackInstall();
  return {ok:false,reason:"flight-runtime-install-failed",diagnostic:boundedDiagnostic("flight-runtime-install-failed",error)};
 }
}

function installSeikkaFlightRuntimeNow({windowRef,documentRef,questRuntime,framePoints:framePointsInput,rollback}){
 const bridge=windowRef.AstralAnimationBridge,camera=windowRef.AstralCameraControlsD08e;
 const ground=windowRef.AstralTerrainD14B?.sample?.(0,4);
 const spawnPosition=[0,(Number.isFinite(ground)?ground:-.57)+.40,4];
 let actor=bridge.entities().find(item=>item.dragon);
 // SEIKKA-DRAGON-DIAG06: the board restores the saved scene
 // (localStorage astral.3d.draft.02cl.v1) at startup, so on a browser
 // with history the dragon actor may already exist — inserted in an
 // earlier session, possibly beside the field (origin x ~23.79 before
 // CAMERA03 changed the install order). A pre-existing actor is NOT
 // re-inserted, so its origin is whatever the saved scene stored.
 // Record it: it is the discriminator between "fresh insert near
 // home" and "saved scene, origin far from home".
 const actorPreExisted=!!actor;
 if(!actor){
  if(typeof windowRef.astralInsertDragon!=="function")return {ok:false,reason:"dragon-insertion-failed"};
  rollback.mutated=true;
  if(windowRef.astralInsertDragon()!==true)return {ok:false,reason:"dragon-insertion-failed"};
  actor=bridge.entities().find(item=>item.dragon);
 }
 if(!actor)return {ok:false,reason:"dragon-actor-unavailable"};
 const origin=bridge.actorCenter(actor.id);
 if(!finitePoint(origin))return {ok:false,reason:"dragon-origin-unavailable"};
 recordSeikkaInstall({source:"fresh",actorPreExisted,origin:origin.slice(),
  spawnPosition:spawnPosition.slice(),at:Date.now?.()??null});
 const framePoints=framePointsInput||questRuntime?.framePoints?.()||[spawnPosition];
 // SEIKKA-START-CAMERA04 (portrait round 3): the start framing must be
 // deterministic regardless of saved settings/state. The board keeps a
 // saved free-camera pose (d14SavedFreeCamera, created when leaving
 // free mode) and d14CameraSetMode('free') RESTORES it, overriding
 // whatever pose is current; d10ReleaseCamera does the same for the
 // rider camera. Install used to frameUfo first and setMode('free')
 // after, so on a browser whose boot path had created a saved pose
 // (saved workspace/scene on the device; a fresh profile never does)
 // the saved close-up pose replaced the start framing and the dragon
 // was off-screen in portrait, also after reload. The mode switch now
 // happens BEFORE frameUfo, so any saved-pose restore is consumed
 // first and the deterministic start framing is the last word. Aspect
 // comes from the window (the device truth; the canvas rect can still
 // be inset by menu-skin layout at install time), falling back to the
 // canvas rect.
 const currentAspect=()=>{
  try{
   if(windowRef.innerWidth>0&&windowRef.innerHeight>0)return windowRef.innerWidth/windowRef.innerHeight;
   const rect=documentRef.getElementById?.("astral-3d-canvas")?.getBoundingClientRect?.();
   if(rect?.width>0&&rect?.height>0)return rect.width/rect.height;
  }catch{/* unknown aspect keeps the original framing */}
  return NaN;
 };
 // SEIKKA-START-CAMERA03: anchor portrait on where the dragon is
 // actually rendered (placement clamp), not the logical home.
 const dragonCenter=seikkaRenderedDragonCenter(origin,spawnPosition);
 const startAspect=currentAspect();
 const startFramePoints=seikkaStartFramePoints(framePoints,startAspect,dragonCenter);
 // SEIKKA-START-CAMERA05 (portrait round 4): CAMERA04 shipped and the
 // device still showed the close labyrinth, with Seuraa and Palauta
 // not changing the view — yet frameUfo's final pose is deterministic
 // given the points. So on the device either something re-poses the
 // camera after install, the canvas/wrap rect does not match the
 // window (saved menu-skin layout cropping the render), or the view
 // modes act on a stale target. Guessing again is not an option:
 // every framing attempt is recorded with the aspect source, window
 // and canvas/wrap rects, buffer size, intended pose and the camera
 // status read back before/after, exposed via status().cameraDiag
 // and window.AstralSeikkaCameraDiag() (plus a HUD line with
 // ?seikkaDiag=1). The framing also self-corrects: a readback
 // mismatch or a canvas rect that disagrees with the window forces
 // the shell layout inline and re-frames, and a bounded guard
 // re-checks during the first seconds (and after Palauta) in case an
 // async boot/restore path re-poses the camera after install. The
 // guard stops at the first user camera gesture or mode change away
 // from free, so it never fights the player.
 const cameraDiag=[];
 const diagNow=()=>{try{return Math.round(windowRef.performance?.now?.()??Date.now());}catch{return 0;}};
 const rectOf=el=>{try{const r=el?.getBoundingClientRect?.();
  return r?{left:Math.round(r.left),top:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)}:null;
 }catch{return null;}};
 const cameraSnapshot=()=>{
  let cam=null,mode=null,orientation=null;
  try{cam=camera.status?.()||null;}catch{cam=null;}
  try{mode=windowRef.AstralViewModesD14A?.mode?.()??null;}catch{mode=null;}
  // CAMERA07: the board's free-camera status carries the real yaw /
  // pitch, so the diagnostics can prove the portrait orientation
  // stuck instead of only the focus and distance.
  try{const ufo=camera.ufoFreeStatus?.();
   if(ufo&&Number.isFinite(ufo.yaw)&&Number.isFinite(ufo.pitch))
    orientation={yaw:Math.round(ufo.yaw*100)/100,pitch:Math.round(ufo.pitch*100)/100};
  }catch{orientation=null;}
  const canvasEl=documentRef.getElementById?.("astral-3d-canvas");
  return {
   mode,
   camera:cam?{focus:finitePoint(cam.focus)?cam.focus.map(v=>Math.round(v*100)/100):null,
    distance:Number.isFinite(cam.distance)?Math.round(cam.distance*100)/100:null,
    eye:finitePoint(cam.eye)?cam.eye.map(v=>Math.round(v*100)/100):null,
    orientation,
    navigation:cam.navigation??null,travel:cam.travel??null}:null,
   window:{innerWidth:windowRef.innerWidth??null,innerHeight:windowRef.innerHeight??null,
    visualWidth:windowRef.visualViewport?.width??null,visualHeight:windowRef.visualViewport?.height??null,
    dpr:windowRef.devicePixelRatio??null},
   canvas:rectOf(canvasEl),
   buffer:canvasEl?{width:canvasEl.width??null,height:canvasEl.height??null}:null,
   wrap:rectOf(canvasEl?.parentElement)
  };
 };
 const recordDiag=(type,extra={})=>{
  cameraDiag.push({t:diagNow(),type,...extra,snapshot:cameraSnapshot()});
  if(cameraDiag.length>40)cameraDiag.splice(0,cameraDiag.length-40);
 };
 const intendedPose=()=>seikkaStartCameraPose(framePoints,currentAspect(),dragonCenter);
 const poseMatches=(snap,intended)=>{
  const cam=snap?.camera;
  if(!cam||!finitePoint(cam.focus)||!Number.isFinite(cam.distance)||!intended)return null;
  const focusOff=Math.hypot(...cam.focus.map((v,i)=>v-intended.focus[i]));
  if(!(focusOff<=.5&&cam.distance>=intended.distance*.8&&cam.distance<=intended.distance*2.5))return false;
  // CAMERA07: when the board reports its real orientation, the
  // portrait yaw/pitch must match too; without it (test doubles)
  // focus and distance are the whole check, as before.
  if(cam.orientation&&Number.isFinite(intended.yaw)&&Number.isFinite(intended.pitch)){
   return Math.abs(cam.orientation.yaw-intended.yaw)<=.05&&Math.abs(cam.orientation.pitch-intended.pitch)<=.05;
  }
  return true;
 };
 const rectMismatch=snap=>{
  const r=snap?.canvas,w=snap?.window;
  if(!r||!w?.innerWidth||!w?.innerHeight)return false;
  if(r.width<40||r.height<40)return true;
  const rectAspect=r.width/r.height,winAspect=w.innerWidth/w.innerHeight;
  return Math.abs(rectAspect-winAspect)/winAspect>.08||
   r.width>w.innerWidth+2||r.height>w.innerHeight+2||r.left<-2||r.top<-2;
 };
 const forceShellLayout=()=>{
  // Inline !important beats any saved menu-skin layout variables.
  let forced=false;
  try{
   const canvasEl=documentRef.getElementById?.("astral-3d-canvas");
   for(const el of [canvasEl?.parentElement?.parentElement,canvasEl?.parentElement,canvasEl]){
    if(!el?.style?.setProperty)continue;
    el.style.setProperty("position",el===canvasEl?.parentElement?.parentElement?"fixed":"absolute","important");
    el.style.setProperty("inset","0","important");
    el.style.setProperty("left","0","important");
    el.style.setProperty("top","0","important");
    el.style.setProperty("width",el===canvasEl?.parentElement?.parentElement?"100vw":"100%","important");
    el.style.setProperty("height",el===canvasEl?.parentElement?.parentElement?"100dvh":"100%","important");
    el.style.setProperty("max-width","none","important");
    el.style.setProperty("max-height","none","important");
    el.style.setProperty("margin","0","important");
    forced=true;
   }
   windowRef.dispatchEvent?.(new windowRef.Event("resize"));
  }catch{/* layout forcing is best-effort; diagnostics still record */}
  return forced;
 };
 let framingNow=false;
 const applyStartFraming=(source="install")=>{
  if(framingNow)return false;
  framingNow=true;
  try{
   const aspect=currentAspect(),intended=intendedPose();
   recordDiag("frame-before",{source,aspect,
    aspectSource:windowRef.innerWidth>0?"window":"canvas",
    intended:intended?{focus:intended.focus,distance:intended.distance,yaw:intended.yaw,pitch:intended.pitch}:null});
   // SEIKKA-START-CAMERA01/04: free upper-diagonal overview; the mode
   // switch (and its saved-pose restore) runs first, frameUfo last.
   const switchToFree=()=>{try{windowRef.AstralViewModesD14A?.setMode?.(SEIKKA_START_CAMERA_MODE);}catch{/* overview framing stays if view modes are unavailable */}};
   switchToFree();
   // CAMERA07: portrait framing hands frameUfo the flat easterly
   // orientation; landscape passes none and keeps the proven pose.
   const orientation=seikkaStartOrientation(currentAspect());
   let ok=camera.frameUfo(seikkaStartFramePoints(framePoints,currentAspect(),dragonCenter),orientation);
   let snap=cameraSnapshot();
   const matches=poseMatches(snap,intended),cropped=rectMismatch(snap);
   recordDiag("frame-after",{source,ok:!!ok,matches,cropped});
   if(ok&&(matches===false||cropped)){
    // The pose did not stick or the render rect disagrees with the
    // window: force the shell layout and frame once more.
    const forced=forceShellLayout();
    switchToFree();
    ok=camera.frameUfo(seikkaStartFramePoints(framePoints,currentAspect(),dragonCenter),seikkaStartOrientation(currentAspect()));
    snap=cameraSnapshot();
    recordDiag("frame-retry",{source,forced,ok:!!ok,matches:poseMatches(snap,intended),cropped:rectMismatch(snap)});
   }
   return ok;
  }finally{framingNow=false;}
 };
 // SEIKKA-START-CAMERA05 guard: bounded re-checks after install and
 // after Palauta. If an async boot/restore path re-poses the camera
 // or the layout settles into a cropped rect, the start framing is
 // re-asserted; the first user camera gesture ends the guard.
 let userCameraInput=false;
 const guardTimers=new Set();
 const checkCameraGuard=source=>{
  if(!running||userCameraInput)return;
  let mode=null;
  try{mode=windowRef.AstralViewModesD14A?.mode?.();}catch{mode=null;}
  if(mode!==SEIKKA_START_CAMERA_MODE)return;
  const snap=cameraSnapshot(),intended=intendedPose();
  const matches=poseMatches(snap,intended),cropped=rectMismatch(snap);
  recordDiag("guard-check",{source,matches,cropped});
  if(matches===false||cropped)applyStartFraming("guard:"+source);
 };
 const armCameraGuard=()=>{
  for(const delay of [50,300,1000,2500,5000]){
   try{
    const timer=setTimeout(()=>{guardTimers.delete(timer);checkCameraGuard("timer"+delay);},delay);
    timer?.unref?.();guardTimers.add(timer);
   }catch{/* install framing already applied */}
  }
 };
 const onViewportChange=()=>{
  try{
   const timer=setTimeout(()=>{guardTimers.delete(timer);checkCameraGuard("viewport");},60);
   timer?.unref?.();guardTimers.add(timer);
  }catch{/* guard timers still cover install */}
 };
 const restoreStart=()=>{userCameraInput=false;const ok=applyStartFraming("palauta");armCameraGuard();return ok;};
 const restoreHeadAlpha=installSeikkaHeadAlpha(windowRef,actor.id);
 rollback.restoreHeadAlpha=restoreHeadAlpha;
 if(restoreHeadAlpha)rollback.mutated=true;
 rollback.cameraTouched=true;rollback.mutated=true;
 rollback.viewModeTouched=true;
 camera.enable(true);
 if(!applyStartFraming("install"))return {ok:false,reason:"free-camera-frame-failed"};
 // SEIKKA-START-CAMERA05: Seuraa/Silmistä must target this dragon, not
 // whatever actor a saved scene left selected (round 4: Seuraa did
 // not change the view on the device at all).
 try{
  const chosen=windowRef.AstralViewModesD14A?.choose?.(actor.id);
  recordDiag("choose-target",{actorId:actor.id,chosen:chosen??null});
 }catch{recordDiag("choose-target",{actorId:actor.id,chosen:null});}
 const pilot=createSeikkaFlightPilot({bridge,camera,actorId:actor.id,origin,spawnPosition,framePoints:startFramePoints,startOrientation:seikkaStartOrientation(startAspect)});
 // Waypoint navigation (2D map long-press): the navigator steers the
 // dragon to a map destination on its own. Any manual input cancels it.
 const waypointNav=createWaypointNavigator({terrainSample:(x,z)=>windowRef.AstralTerrainD14B?.sample?.(x,z)});
 const canvas=documentRef.getElementById("astral-3d-canvas"),host=canvas?.parentElement;
 if(!host)return {ok:false,reason:"flight-canvas-unavailable"};
 const tr=(fi,en)=>documentRef.documentElement?.lang==="en"?en:fi;
 const style=documentRef.createElement("style");style.id="seikka-flight-control-style";
 // SEIKKA-PERF08: no backdrop blur on any Seikka overlay — compositing
 // blurred surfaces over the repainting WebGL canvas froze the game on
 // a phone in v7. The translucent rgba backgrounds stay.
 style.textContent=`
 /* SEIKKA-FULLSCREEN11: HUD is exactly two rows (heading + readings)
    and narrow enough to end above the small map (top 64); v10's wide
    three-row pill slid under the map panel in production. */
 #seikka-flight-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));z-index:120;max-width:min(78vw,380px);padding:4px 9px;border:1px solid #ffffff50;border-radius:14px;background:#10232d55;color:#fff;text-shadow:0 1px 3px #000b;font:11px/1.25 system-ui;pointer-events:none}
 #seikka-flight-hud strong{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #seikka-flight-hud span{display:block;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #seikka-flight-stop{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:140;width:36px;height:36px;border:1px solid #ffffff66;border-radius:50%;background:#10232d55;color:#fff;font:18px system-ui;touch-action:manipulation}
 #seikka-flight-stick{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:140;width:104px;height:104px;border:1px solid #ffffff66;border-radius:50%;background:#10232d48;display:grid;place-items:center;touch-action:none;opacity:.82}
 #seikka-flight-stick:before{content:"";position:absolute;inset:23%;border:1px solid #ffffff44;border-radius:50%}
 #seikka-flight-knob{position:absolute;width:42px;height:42px;border:1px solid #ffffff99;border-radius:50%;background:#d8e6d788;box-shadow:0 2px 8px #0005;pointer-events:none}
 #seikka-flight-actions{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:140;display:flex;flex-direction:column;gap:10px;align-items:center}
 #seikka-flight-actions button{width:64px;height:64px;border:1px solid #ffffff66;border-radius:50%;background:#10232d55;color:#fff;text-shadow:0 1px 3px #000b;font:700 22px system-ui;touch-action:none;opacity:.82}
 #seikka-flight-actions button:active,#seikka-flight-stick:active{background:#315c6b88}
 #seikka-flight-actions #seikka-flight-forward{width:98px;height:64px;border-radius:999px;font-size:16px;white-space:nowrap;background:#315c6b77}
 @media(max-width:420px){#seikka-flight-stick{width:88px;height:88px}#seikka-flight-knob{width:36px;height:36px}#seikka-flight-actions button{width:58px;height:58px}#seikka-flight-actions #seikka-flight-forward{width:90px;height:58px;font-size:15px}}
 /* SEIKKA-FULLSCREEN10: the editor menu bar is hidden in game mode, so
    the stick and permanent buttons sit at the bottom edge (safe-area
    aware) in every orientation, clear of the small map above them. */
 `;
 rollback.mutated=true;
 documentRef.head.append(style);
 const hud=documentRef.createElement("div");hud.id="seikka-flight-hud";hud.setAttribute("role","status");hud.setAttribute("aria-live","polite");
 const heading=documentRef.createElement("strong");heading.textContent=tr("🐉 Kristallien etsintä","🐉 Crystal hunt");
 const status=documentRef.createElement("span");status.textContent=tr("Ohjaa sauvalla · kerää 3 kristallia","Steer with stick · collect 3 crystals");
 hud.append(heading,status);
 // SEIKKA-START-CAMERA05: opt-in visible diagnostics (?seikkaDiag=1)
 // so a device test can read the real camera state off the screen.
 let diagLine=null,diagLineAt=-1;
 try{
  if(new URLSearchParams(windowRef.location?.search||"").get("seikkaDiag")==="1"){
   diagLine=documentRef.createElement("span");diagLine.id="seikka-camera-diag";
   hud.append(diagLine);
  }
 }catch{diagLine=null;}
 // SEIKKA-DRAGON-DIAG06: second diagnostics line with the dragon's
 // live position (logical / origin / rendered / screen / in-frame),
 // flight state, input source and install source — the camera line
 // above already proved the pose, this line proves where the dragon
 // is (or is not) when the camera points at home.
 let dragonLine=null;
 try{
  if(new URLSearchParams(windowRef.location?.search||"").get("seikkaDiag")==="1"){
   dragonLine=documentRef.createElement("span");dragonLine.id="seikka-dragon-diag";
   hud.append(dragonLine);
  }
 }catch{dragonLine=null;}
 const onUserCameraInput=()=>{userCameraInput=true;};
 try{
  canvas.addEventListener?.("pointerdown",onUserCameraInput,{capture:true,passive:true});
  canvas.addEventListener?.("wheel",onUserCameraInput,{capture:true,passive:true});
  windowRef.addEventListener?.("resize",onViewportChange);
  windowRef.addEventListener?.("orientationchange",onViewportChange);
  documentRef.addEventListener?.("fullscreenchange",onViewportChange);
 }catch{/* guard timers still cover install */}
 const stopButton=documentRef.createElement("button");stopButton.id="seikka-flight-stop";stopButton.type="button";stopButton.textContent="×";stopButton.setAttribute("aria-label",tr("Keskeytä tehtävä","Stop quest"));
 const stick=documentRef.createElement("div");stick.id="seikka-flight-stick";stick.setAttribute("role","group");stick.setAttribute("aria-label",tr("Lennon suunta ja kaasun ohjaus","Flight direction and throttle"));
 const knob=documentRef.createElement("div");knob.id="seikka-flight-knob";stick.append(knob);
 const actions=documentRef.createElement("div");actions.id="seikka-flight-actions";
 const climb=documentRef.createElement("button");climb.type="button";climb.id="seikka-flight-climb";climb.textContent="↑";climb.setAttribute("aria-label",tr("Nouse","Climb"));
 // SEIKKA-CONTROL09: the three primary flight controls are permanent,
 // large buttons beside the stick. They never live in the minimizable
 // camera box (v7 put Lennä eteen there, so in narrow portrait it
 // started hidden behind the minimized box and takeoff was impossible).
 const forwardButton=documentRef.createElement("button");forwardButton.type="button";forwardButton.id="seikka-flight-forward";
 // SEIKKA-FULLSCREEN10: short one-line label (the full "Lennä eteen"
 // wrapped to two lines in the pill on Mika's phone); the aria-label
 // and title keep the full meaning.
 forwardButton.textContent=tr("🐉 ↑ Eteen","🐉 ↑ Fly");
 forwardButton.setAttribute("aria-label",tr("Lennä lohikäärmeellä eteen, pidä pohjassa","Fly the dragon forward, hold"));
 forwardButton.title=tr("Lennon kaasu: pidä pohjassa","Flight throttle: hold");
 if(forwardButton.dataset)forwardButton.dataset.seikkaFlightForward="1";
 const descend=documentRef.createElement("button");descend.type="button";descend.id="seikka-flight-descend";descend.textContent="↓";descend.setAttribute("aria-label",tr("Laskeudu","Descend"));
 actions.append(climb,forwardButton,descend);host.append(hud,stopButton,stick,actions);
 const held={throttle:0,turn:0,lift:0},keys=new Set();
 const external={forward:0};
 let stickPointer=null,stickLocked=false,stickActive=false;
 const setStick=event=>{
  const r=stick.getBoundingClientRect(),dx=(event.clientX-(r.left+r.width/2))/(r.width*.34),dy=(event.clientY-(r.top+r.height/2))/(r.height*.34);
  const x=clamp(dx,-1,1),y=clamp(dy,-1,1);held.turn=x;held.throttle=Math.max(0,-y);
  knob.style.transform="translate("+Math.round(x*30)+"px,"+Math.round(y*30)+"px)";
 };
 // Accept a stick move while the stick is held. The pointer id normally
 // matches the pointerdown id; if no matching move has arrived yet (some
 // drivers re-id moves, or deliver them to the window with a fresh id),
 // accept the move anyway so the stick never goes dead on a live hold.
 // Once a matching move arrives the stick locks to that id.
 const acceptStickMove=event=>{
  if(!stickActive)return false;
  if(event.pointerId!=null&&event.pointerId!==stickPointer&&stickLocked)return false;
  if(event.pointerId===stickPointer)stickLocked=true;
  return true;
 };
 stick.addEventListener("pointerdown",event=>{event.preventDefault();stickActive=true;stickPointer=event.pointerId;stickLocked=false;try{stick.setPointerCapture(event.pointerId);}catch{/* capture unavailable: window fallback keeps the stick live */}setStick(event);});
 stick.addEventListener("pointermove",event=>{if(acceptStickMove(event))setStick(event);});
 const releaseStick=event=>{if(!stickActive)return;if(event&&event.pointerId!=null&&event.pointerId!==stickPointer&&stickLocked)return;stickActive=false;stickPointer=null;stickLocked=false;held.turn=0;held.throttle=0;knob.style.transform="translate(0,0)";};
 stick.addEventListener("pointerup",releaseStick);stick.addEventListener("pointercancel",releaseStick);stick.addEventListener("lostpointercapture",releaseStick);
 const onWindowStickMove=event=>{if(acceptStickMove(event))setStick(event);};
 windowRef.addEventListener("pointermove",onWindowStickMove);
 rollback.cleanup=()=>{windowRef.removeEventListener("pointermove",onWindowStickMove);};
 const bindLift=(button,value)=>{const down=event=>{event.preventDefault();held.lift=value;try{button.setPointerCapture(event.pointerId)}catch{}};const up=()=>{if(held.lift===value)held.lift=0;};button.addEventListener("pointerdown",down);["pointerup","pointercancel","lostpointercapture"].forEach(name=>button.addEventListener(name,up));};
 bindLift(climb,1);bindLift(descend,-1);
 const pressForward=event=>{event.preventDefault?.();external.forward=1;try{forwardButton.setPointerCapture?.(event.pointerId);}catch{}};
 const releaseForward=()=>{external.forward=0;};
 forwardButton.addEventListener("pointerdown",pressForward);
 ["pointerup","pointercancel","lostpointercapture"].forEach(name=>forwardButton.addEventListener(name,releaseForward));
 const releaseAllInput=()=>{held.throttle=0;held.turn=0;held.lift=0;external.forward=0;keys.clear();stickActive=false;stickPointer=null;stickLocked=false;knob.style.transform="translate(0,0)";};
 windowRef.addEventListener?.("blur",releaseAllInput);
 rollback.cleanup=()=>{
  windowRef.removeEventListener("pointermove",onWindowStickMove);
  windowRef.removeEventListener?.("blur",releaseAllInput);
 };
 // SEIKKA-CONTROL09: the shared camera bar keeps its own camera
 // buttons, including "↑ Eteen" as a camera move. The flight-forward
 // control is the permanent button above, so there is exactly one
 // Lennä eteen and it cannot be hidden by minimizing the camera box.
 // Camera movement buttons are labelled as camera moves so the two
 // Eteen meanings stay apart.
 try{
  const cameraBar=documentRef.getElementById("astral-camera-nav-bar");
  if(cameraBar){
   for(const b of Array.from(cameraBar.querySelectorAll?.("button")||[])){
    const label=String(b.textContent||"").trim();
    if(/Eteen|Forward|Sisään|Ulos|Taakse|Sivulle|Ylös|Alas|Enter|Exit|Back|Strafe|Up|Down/.test(label)){
     b.setAttribute?.("aria-label",tr("Kamera: ","Camera: ")+label);
     b.title=tr("Kameran liike","Camera movement");
     if(b.dataset)b.dataset.seikkaCameraMove="1";
    }
    // SEIKKA-START-CAMERA04: the bar's Palauta button is the board's
    // spectator-4 reset, which does nothing for the Seikka start view
    // (no circus scene). In Seikka, Palauta restores the deterministic
    // start framing. The button node is cloned so the board listener
    // is dropped, not fought with capture ordering.
    if(/Palauta|Reset/.test(label)&&typeof b.cloneNode==="function"&&typeof b.replaceWith==="function"){
     const restoreButton=b.cloneNode(true);
     restoreButton.setAttribute?.("aria-label",tr("Palauta aloituskuvakulma","Restore start camera"));
     restoreButton.title=tr("Palauta aloituskuvakulma","Restore start camera");
     if(restoreButton.dataset)restoreButton.dataset.seikkaRestoreStart="1";
     restoreButton.addEventListener("click",event=>{
      event?.preventDefault?.();event?.stopPropagation?.();
      restoreStart();
     });
     b.replaceWith(restoreButton);
    }
   }
  }
 }catch{/* camera labels are cosmetic; flight controls are permanent */}
 // Effective throttle: the HUD must show what the engine really does, so
 // the lift spool (0.6 while grounded with lift held) counts as throttle.
 // ArrowUp and the rewired Eteen button both give full forward flight
 // (throttle + lift); W gives throttle alone; Shift+ArrowUp is level flight.
 const input=(airborne,flightState)=>{
  const upKey=keys.has("arrowup"),forwardKey=keys.has("w")||upKey;
  const lift=clamp(held.lift+external.forward+(upKey&&!keys.has("shift")?1:0)+(keys.has("arrowdown")?-1:0),-1,1);
  const spool=!airborne&&lift>.35?.6:0;
  // Effective throttle: the HUD must show what the engine really does.
  // Lift is engine work both on the ground (spool) and in the air, so a
  // Nouse hold reads ~60% at any altitude instead of 0% once airborne.
  const manual={throttle:clamp(Math.max(held.throttle,external.forward,forwardKey?1:0,spool,airborne&&lift>.35?.6:0),0,1),
   turn:clamp(held.turn+(keys.has("a")||keys.has("arrowleft")?-1:0)+(keys.has("d")||keys.has("arrowright")?1:0),-1,1),
   lift};
  // Manual input always wins: stick, keys, Nouse/Laskeudu or Eteen cancels
  // an active waypoint journey mid-flight.
  // SEIKKA-DRAGON-DIAG06: the input source is tagged so the device
  // diagnostics can tell a manual hold from waypoint autopilot: the
  // navigator is the only source of exactly 0.7 throttle (distance
  // 4-10), so a 70% reading at "start" proves a waypoint was driving.
  if(held.throttle>0||held.turn!==0||held.lift!==0||keys.size>0||external.forward>0){if(waypointNav.active())waypointNav.clear();return {...manual,source:"manual"};}
  if(flightState&&waypointNav.active()){
   const nav=waypointNav.inputFor(flightState);
   if(nav)return {...nav,source:"waypoint"};
   waypointNav.clear();
  }
  return {...manual,source:"none"};
 };
 // SEIKKA-FLIGHT04: a key must keep working across repeated presses, not
 // only while physically held. The browser test tool (and tap-typing)
 // sends keydown/keyup pairs, so a bare Set drops the input between
 // presses and the dragon never takes off. A key therefore stays live
 // for KEY_GRACE_MS after keyup; a new keydown clears the pending
 // release. A real hold still works: auto-repeat keydowns keep
 // refreshing the key, and no timer runs until the final keyup.
 // "shift" is tracked too, so Shift+ArrowUp is level flight as intended.
 const keyReleaseTimers=new Map(),KEY_GRACE_MS=350;
 const onKey=event=>{const key=String(event.key||"").toLowerCase();if(["w","a","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(key)){const pending=keyReleaseTimers.get(key);if(pending!=null){clearTimeout(pending);keyReleaseTimers.delete(key);}keys.add(key);event.preventDefault();}};
 const offKey=event=>{const key=String(event.key||"").toLowerCase();if(!keys.has(key))return;const old=keyReleaseTimers.get(key);if(old!=null)clearTimeout(old);keyReleaseTimers.set(key,setTimeout(()=>{keys.delete(key);keyReleaseTimers.delete(key);},KEY_GRACE_MS));};
 rollback.cleanup=()=>{
  windowRef.removeEventListener("pointermove",onWindowStickMove);
  windowRef.removeEventListener?.("blur",releaseAllInput);
  documentRef.removeEventListener("keydown",onKey);
  documentRef.removeEventListener("keyup",offKey);
  for(const t of keyReleaseTimers.values())clearTimeout(t);
  keyReleaseTimers.clear();
 };
 documentRef.addEventListener("keydown",onKey);documentRef.addEventListener("keyup",offKey);
 let running=true,raf=0,lastStamp=null,elapsed=0,airborne=false,lastState=pilot.status().state;
 // SEIKKA-DRAGON-DIAG06: live dragon-position diagnostics. Logical
 // position is the flight model's state; rendered centre is origin +
 // the placement-clamped offset (the bridge applies placement() to
 // every animate entry, clamping each component to +/-12 — the same
 // formula as seikkaRenderedDragonCenter, here for the live position
 // instead of the spawn). The screen position uses the board's own
 // projection (bridge.project === projectEndpoint), so the numbers
 // are the board's truth, not a mirror: if the centre is in frame
 // and the dragon still cannot be seen, the cause is drawing, not
 // position or camera. liveCenter re-reads actorCenter every call:
 // if the stored strokes moved, it diverges from install-time origin.
 let lastInput=null,lastInputSource="none",lastAnimateOk=null;
 const dragonSnapshot=()=>{
  const st=pilot.status().state;
  const logical=st.position.slice();
  const offset=logical.map((v,i)=>v-origin[i]);
  const rendered=origin.map((v,i)=>v+clamp(offset[i],-SEIKKA_PLACEMENT_LIMIT,SEIKKA_PLACEMENT_LIMIT));
  const snap=cameraSnapshot();
  let projected=null,inFrame=null;
  try{
   const p=bridge.project?.(rendered);
   if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&snap?.canvas){
    const r=snap.canvas;
    projected={x:Math.round(p.x),y:Math.round(p.y),depth:Math.round((p.depth??0)*100)/100};
    inFrame=Math.abs(2*(p.x-r.left)/r.width-1)<=.78&&Math.abs(2*(p.y-r.top)/r.height-1)<=.66;
   }
  }catch{projected=null;inFrame=null;}
  let liveCenter=null;
  try{const c=bridge.actorCenter?.(actor.id);if(finitePoint(c))liveCenter=c.map(v=>Math.round(v*100)/100);}catch{liveCenter=null;}
  const fmt=p=>p.map(v=>Math.round(v*100)/100).join(",");
  return {logical:fmt(logical),spawn:fmt(spawnPosition),origin:fmt(origin),
   rendered:fmt(rendered),liveCenter,projected,inFrame,
   speed:Math.round(st.speed*10)/10,phase:st.phase,airborne:!!st.airborne,
   throttle:lastInput?Math.round((lastInput.throttle??0)*100):0,inputSource:lastInputSource,
   waypoint:waypointNav.status(),animateOk:lastAnimateOk,
   installSource:lastSeikkaInstallRecord?.source??null,actorPreExisted};
 };
 const dragonDiagLine=()=>{
  const d=dragonSnapshot();
  return "drg log="+d.logical+" org="+d.origin+" rend="+d.rendered+
   " scr="+(d.projected?d.projected.x+","+d.projected.y:"?")+" in="+(d.inFrame===null?"?":d.inFrame?"Y":"N")+
   " spd="+d.speed.toFixed(1)+" thr="+d.throttle+"% ph="+d.phase+
   " src="+d.inputSource+" wp="+(d.waypoint?"Y":"-")+" anim="+(d.animateOk===null?"?":d.animateOk?"ok":"FAIL")+
   " inst="+d.installSource+" pre="+(d.actorPreExisted?"Y":"N");
 };
 // SEIKKA-P0 (issue #69): loop errors are bounded and visible, never
 // silently swallowed. The last error is kept for status(), shown in
 // the HUD while it is fresh, and logged throttled (first occurrence,
 // a changed error, then every 300th repeat) so a per-frame failure
 // cannot flood the console or the phone's main thread.
 const diagnostic={count:0,last:null,lastAt:-Infinity};
 const recordDiagnostic=(code,error)=>{
  const entry=boundedDiagnostic(code,error);
  diagnostic.count++;
  const changed=!diagnostic.last||diagnostic.last.code!==entry.code||diagnostic.last.message!==entry.message;
  diagnostic.last=entry;diagnostic.lastAt=elapsed;
  if(changed||diagnostic.count%300===0){
   try{(windowRef.console||globalThis.console)?.error?.("[Seikka] "+entry.code+": "+entry.message);}catch{/* diagnostics must not break the loop */}
  }
 };
 // SEIKKA-CRYSTAL06: one bad frame must never kill the game loop. The v5
 // freeze was a single throw inside tick that stopped the rAF chain for
 // good: the HUD, the dragon and the map all froze until reload. The tick
 // body is therefore guarded and the next frame is always scheduled while
 // the runtime runs; a failing quest step only skips that frame's
 // collection, and a failing bridge update keeps the last good state.
 function tick(stamp){
  if(!running)return;
  try{
   const dt=lastStamp==null?0:Math.min(.05,Math.max(0,(stamp-lastStamp)/1000));lastStamp=stamp;elapsed+=dt;
   let inp={throttle:0,turn:0,lift:0},s=lastState;
   try{
    inp=input(airborne,lastState);
    lastInput=inp;lastInputSource=inp?.source||"none";
    const updated=pilot.update(inp,dt,elapsed);
    s=updated.state;airborne=s.airborne;lastState=s;
    lastAnimateOk=updated.rendered?.ok!==false;
    if(updated.rendered?.ok===false)recordDiagnostic("animation-bridge",updated.rendered.reason||"animate-failed");
   }catch(error){recordDiagnostic("flight-update",error);/* keep the last good state; the loop survives */}
   if(waypointNav.active()&&waypointNav.reached(s))waypointNav.clear();
   const phase=s.phase==="takeoff"?tr("Lentoonlähtö","Takeoff"):s.phase==="climb"?tr("Nousu","Climb"):
    s.phase==="glide"?tr("Liito","Glide"):s.phase==="descent"?tr("Laskeutuminen","Descent"):
    s.phase==="landed"?tr("Maassa","Landed"):tr("Kiihdytys","Acceleration");
   let quest=null;
   try{quest=questRuntime?.step?.(s.position,{landed:!s.airborne&&(s.phase==="landed"||s.phase==="grounded")})||null;}
   catch(error){quest=null;recordDiagnostic("quest-update",error);}
   // SEIKKA-P0: the readings row carries readings only. The old long
   // quest sentence overflowed the pill and truncated the crystal
   // count ("💎 …") even on a 1920px desktop; guidance lives in the
   // heading, the row ends with phase/completion and any fresh error.
   const warning=diagnostic.last&&elapsed-diagnostic.lastAt<5?" · ⚠ "+diagnostic.last.code:"";
   status.textContent=tr("Nopeus ","Speed ")+s.speed.toFixed(1)+" · "+tr("Kaasu ","Throttle ")+Math.round(inp.throttle*100)+"% · "+tr("Korkeus ","Altitude ")+
    Math.max(0,s.position[1]-s.groundY).toFixed(1)+" · 💎 "+(quest?.collected||0)+"/3 · "+(quest?.complete?tr("Kotona! 🏠","Home! 🏠"):phase)+warning;
   if(diagLine&&elapsed-diagLineAt>=.5){
    diagLineAt=elapsed;
    const snap=cameraSnapshot(),intended=intendedPose();
    // CAMERA07: yaw/pitch on the HUD line so the device test can
    // read the real orientation off the screen (actual from the
    // board when reported, otherwise the intended pose).
    const yawPitch=snap.camera?.orientation?
     " yaw="+snap.camera.orientation.yaw+" pitch="+snap.camera.orientation.pitch:
     intended?" yaw="+intended.yaw+" pitch="+intended.pitch:"";
    diagLine.textContent="diag mode="+snap.mode+" dist="+(snap.camera?.distance??"?")+"/"+(intended?Math.round(intended.distance):"?")+yawPitch+
     " focus="+(snap.camera?.focus?snap.camera.focus.join(","):"?")+
     " win="+snap.window.innerWidth+"x"+snap.window.innerHeight+
     " canvas="+(snap.canvas?snap.canvas.width+"x"+snap.canvas.height+"@"+snap.canvas.left+","+snap.canvas.top:"?")+
     " match="+poseMatches(snap,intended)+" crop="+rectMismatch(snap);
    if(dragonLine){
     try{dragonLine.textContent=dragonDiagLine();}catch{/* camera line already updated */}
    }
   }
  }catch(error){
   // Last resort: a single bad frame still schedules the next one.
   recordDiagnostic("flight-frame",error);
  }finally{
   if(running)raf=windowRef.requestAnimationFrame(tick);
  }
 }
 let runtime=null;
 const onPageHide=()=>stop(true);
 function stop(restorePreview=true){
  // SEIKKA-P0: stop always drops the global handle (even when already
  // stopped), so a later install creates a fresh working instance
  // instead of returning this stopped one (issue #69 finding 4).
  try{
   if(runtime&&windowRef.AstralSeikkaFlightRuntime===runtime)delete windowRef.AstralSeikkaFlightRuntime;
  }catch{try{windowRef.AstralSeikkaFlightRuntime=undefined;}catch{/* debug hook only */}}
  if(!running)return;running=false;waypointNav.clear();for(const t of keyReleaseTimers.values())clearTimeout(t);keyReleaseTimers.clear();for(const t of guardTimers)clearTimeout(t);guardTimers.clear();if(raf)windowRef.cancelAnimationFrame?.(raf);
  documentRef.removeEventListener("keydown",onKey);documentRef.removeEventListener("keyup",offKey);windowRef.removeEventListener("pointermove",onWindowStickMove);windowRef.removeEventListener?.("blur",releaseAllInput);
  windowRef.removeEventListener?.("pagehide",onPageHide);
  try{
   canvas.removeEventListener?.("pointerdown",onUserCameraInput,{capture:true});
   canvas.removeEventListener?.("wheel",onUserCameraInput,{capture:true});
   windowRef.removeEventListener?.("resize",onViewportChange);
   windowRef.removeEventListener?.("orientationchange",onViewportChange);
   documentRef.removeEventListener?.("fullscreenchange",onViewportChange);
   if(windowRef.AstralSeikkaCameraDiag)delete windowRef.AstralSeikkaCameraDiag;
  }catch{/* listeners are best-effort */}
  restoreHeadAlpha?.();
  if(restorePreview)bridge.restore?.();else{pilot.reset();pilot.update({},0,0);}
  hud.remove();stopButton.remove();stick.remove();actions.remove();style.remove();
 }
 rollback.cleanup=stop;
 stopButton.addEventListener("click",()=>stop(true));
 windowRef.addEventListener?.("pagehide",onPageHide,{once:true});
 raf=windowRef.requestAnimationFrame(tick);
 runtime=Object.freeze({ok:true,actorId:actor.id,controls:["analoginen läpinäkyvä ohjaussauva","Nouse","Lennä eteen","Laskeudu"],
  status:()=>({ok:running,...pilot.status(),diagnostic:{count:diagnostic.count,last:diagnostic.last?{...diagnostic.last}:null},
   cameraDiag:cameraDiag.slice(),cameraSnapshot:cameraSnapshot(),
   dragon:dragonSnapshot(),install:lastSeikkaInstallRecord?{...lastSeikkaInstallRecord}:null}),stop,
  // 2D map waypoint: set from a long-press on the map. Returns false for
  // an invalid point; the dragon then flies the planned route itself.
  // A null point CANCELS the journey: the map calls this with null for
  // its cancel button and on arrival, so the runtime must honour it
  // instead of silently ignoring it — in v4 the cancel removed the map
  // marker but the navigator kept flying the dragon (throttle 100%).
  setWaypoint(point){
   if(point==null){waypointNav.clear();return true;}
   if(!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
   if(point.y!==undefined&&!Number.isFinite(point.y))return false;
   const st=pilot.status().state;
   // A waypoint on/near a crystal inherits its height even when the
   // caller only supplied XZ, so every crystal (violet included) is
   // collectable by autopilot. The map already attaches the height;
   // this is the runtime-side guarantee for any other caller.
   let targetY=Number.isFinite(point.y)?point.y:null;
   if(targetY===null){
    try{
     const points=questRuntime?.framePoints?.()||[];
     const near=points.slice(1)
       .filter(p=>finitePoint(p))
       .sort((a,b)=>Math.hypot(a[0]-point.x,a[2]-point.z)-Math.hypot(b[0]-point.x,b[2]-point.z))[0];
     if(near&&Math.hypot(near[0]-point.x,near[2]-point.z)<=2.5)targetY=near[1];
    }catch{targetY=null;}
   }
   const target=targetY===null?{x:point.x,z:point.z}:{x:point.x,y:targetY,z:point.z};
   return !!waypointNav.setTarget({x:st.position[0],y:st.position[1],z:st.position[2]},target);
  },
  waypoint:()=>waypointNav.status(),
  clearWaypoint(){waypointNav.clear();return true;},
  // SEIKKA-START-CAMERA04/05: Palauta / deterministic start framing,
  // recomputed at the current aspect (rotation-safe), guard re-armed.
  restoreStartCamera:()=>restoreStart(),
  reset:()=>{elapsed=0;lastStamp=null;waypointNav.clear();const s=pilot.reset();lastState=s;return s;}});
 windowRef.AstralSeikkaFlightRuntime=runtime;
 // SEIKKA-START-CAMERA05: diagnostics hook + bounded guard (replaces
 // the single 50 ms re-frame): re-checks at 50/300/1000/2500/5000 ms
 // and on viewport changes, only while free and untouched by user.
 try{windowRef.AstralSeikkaCameraDiag=()=>({events:cameraDiag.slice(),snapshot:cameraSnapshot(),
  dragon:dragonSnapshot(),install:lastSeikkaInstallRecord?{...lastSeikkaInstallRecord}:null});}catch{/* status() still carries it */}
 // SEIKKA-DRAGON-DIAG06: install-time dragon snapshot — the baseline
 // the device test compares against. If the game later "starts in
 // flight", this event shows whether it was already airborne (or
 // waypoint-driven) at install, or became so afterwards.
 try{recordDiag("dragon-install",{...dragonSnapshot(),actorId:actor.id});}catch{/* camera diag already recorded */}
 recordDiag("installed",{actorId:actor.id});
 armCameraGuard();
 return {ok:true,actorId:actor.id,mode:"shared-xyz-dragon",camera:"free-orbit-field",
  cameraStart:seikkaStartCameraPose(framePoints,startAspect,dragonCenter)};
}
