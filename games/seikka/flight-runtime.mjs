/**
 * Seikka Flight Runtime 01 — binds the existing flight-training model to the
 * existing Liitutaulu dragon actor and free-orbit 3D camera.
 */
import { createFlightState, stepFlight } from "./flight-training.mjs";
import { createWaypointNavigator } from "./waypoint-nav01.mjs";

const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createSeikkaFlightPilot({bridge,camera,actorId,origin,spawnPosition=origin,framePoints=[spawnPosition]}){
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
  camera.frameUfo(framing);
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

export function installSeikkaFlightRuntime({windowRef=globalThis.window,documentRef=globalThis.document,questRuntime=null}={}){
 if(!windowRef||!documentRef)return {ok:false,reason:"browser-unavailable"};
 if(windowRef.AstralSeikkaFlightRuntime)return windowRef.AstralSeikkaFlightRuntime.status();
 const bridge=windowRef.AstralAnimationBridge,camera=windowRef.AstralCameraControlsD08e;
 if(!bridge?.entities||!bridge?.animate||!bridge?.actorCenter||!camera?.enable||!camera?.frameUfo)
  return {ok:false,reason:"shared-flight-runtime-unavailable"};
 const ground=windowRef.AstralTerrainD14B?.sample?.(0,4);
 const spawnPosition=[0,(Number.isFinite(ground)?ground:-.57)+.40,4];
 let actor=bridge.entities().find(item=>item.dragon);
 if(!actor){
  if(typeof windowRef.astralInsertDragon!=="function"||windowRef.astralInsertDragon()!==true)
   return {ok:false,reason:"dragon-insertion-failed"};
  actor=bridge.entities().find(item=>item.dragon);
 }
 if(!actor)return {ok:false,reason:"dragon-actor-unavailable"};
 const origin=bridge.actorCenter(actor.id);
 if(!finitePoint(origin))return {ok:false,reason:"dragon-origin-unavailable"};
 const framePoints=questRuntime?.framePoints?.()||[spawnPosition];
 const restoreHeadAlpha=installSeikkaHeadAlpha(windowRef,actor.id);
 camera.enable(true);
 if(!camera.frameUfo(framePoints)){restoreHeadAlpha?.();return {ok:false,reason:"free-camera-frame-failed"};}
 try{windowRef.AstralViewModesD14A?.setMode?.("follow");}catch{/* overview framing stays if follow is unavailable */}
 const pilot=createSeikkaFlightPilot({bridge,camera,actorId:actor.id,origin,spawnPosition,framePoints});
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
 #seikka-flight-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));z-index:120;max-width:min(56vw,240px);padding:4px 9px;border:1px solid #ffffff50;border-radius:14px;background:#10232d55;color:#fff;text-shadow:0 1px 3px #000b;font:11px/1.25 system-ui;pointer-events:none}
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
 documentRef.head.append(style);
 const hud=documentRef.createElement("div");hud.id="seikka-flight-hud";hud.setAttribute("role","status");hud.setAttribute("aria-live","polite");
 const heading=documentRef.createElement("strong");heading.textContent=tr("🐉 Kristallien etsintä","🐉 Crystal hunt");
 const status=documentRef.createElement("span");status.textContent=tr("Ohjaa sauvalla · kerää 3 kristallia","Steer with stick · collect 3 crystals");
 hud.append(heading,status);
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
 const bindLift=(button,value)=>{const down=event=>{event.preventDefault();held.lift=value;try{button.setPointerCapture(event.pointerId)}catch{}};const up=()=>{if(held.lift===value)held.lift=0;};button.addEventListener("pointerdown",down);["pointerup","pointercancel","lostpointercapture"].forEach(name=>button.addEventListener(name,up));};
 bindLift(climb,1);bindLift(descend,-1);
 const pressForward=event=>{event.preventDefault?.();external.forward=1;try{forwardButton.setPointerCapture?.(event.pointerId);}catch{}};
 const releaseForward=()=>{external.forward=0;};
 forwardButton.addEventListener("pointerdown",pressForward);
 ["pointerup","pointercancel","lostpointercapture"].forEach(name=>forwardButton.addEventListener(name,releaseForward));
 const releaseAllInput=()=>{held.throttle=0;held.turn=0;held.lift=0;external.forward=0;keys.clear();stickActive=false;stickPointer=null;stickLocked=false;knob.style.transform="translate(0,0)";};
 windowRef.addEventListener?.("blur",releaseAllInput);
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
  if(held.throttle>0||held.turn!==0||held.lift!==0||keys.size>0||external.forward>0){if(waypointNav.active())waypointNav.clear();return manual;}
  if(flightState&&waypointNav.active()){
   const nav=waypointNav.inputFor(flightState);
   if(nav)return nav;
   waypointNav.clear();
  }
  return manual;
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
 documentRef.addEventListener("keydown",onKey);documentRef.addEventListener("keyup",offKey);
 let running=true,raf=0,lastStamp=null,elapsed=0,airborne=false,lastState=pilot.status().state;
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
   try{inp=input(airborne,lastState);s=pilot.update(inp,dt,elapsed).state;airborne=s.airborne;lastState=s;}catch{/* keep the last good state; the loop survives */}
   if(waypointNav.active()&&waypointNav.reached(s))waypointNav.clear();
   const phase=s.phase==="takeoff"?tr("Lentoonlähtö","Takeoff"):s.phase==="climb"?tr("Nousu","Climb"):
    s.phase==="glide"?tr("Liito","Glide"):s.phase==="descent"?tr("Laskeutuminen","Descent"):
    s.phase==="landed"?tr("Maassa","Landed"):tr("Kiihdytys","Acceleration");
   let quest=null;
   try{quest=questRuntime?.step?.(s.position,{landed:!s.airborne&&(s.phase==="landed"||s.phase==="grounded")})||null;}catch{quest=null;}
   const cargo=quest?" · 💎 "+quest.collected+"/"+quest.total:"";
   const questText=quest?(quest.complete?tr("Kristallit toimitettu kotiin! 🏠","Crystals delivered home! 🏠"):
    tr("Kerää kaikki kristallit","Collect every crystal")+cargo+(quest.remaining.length?tr(" · etsi taivaalta"," · search the sky"):tr(" · palaa kotiin ja laskeudu"," · return home and land"))):"";
   status.textContent=tr("Nopeus ","Speed ")+s.speed.toFixed(1)+" · "+tr("Kaasu ","Throttle ")+Math.round(inp.throttle*100)+"% · "+tr("Korkeus ","Altitude ")+
    Math.max(0,s.position[1]-s.groundY).toFixed(1)+" · 💎 "+(quest?.collected||0)+"/3 · "+(quest?.complete?tr("Kotona!","Home!"):questText||phase);
  }catch{
   // Last resort: a single bad frame still schedules the next one.
  }finally{
   if(running)raf=windowRef.requestAnimationFrame(tick);
  }
 }
 function stop(restorePreview=true){
  if(!running)return;running=false;waypointNav.clear();for(const t of keyReleaseTimers.values())clearTimeout(t);keyReleaseTimers.clear();if(raf)windowRef.cancelAnimationFrame?.(raf);
  documentRef.removeEventListener("keydown",onKey);documentRef.removeEventListener("keyup",offKey);windowRef.removeEventListener("pointermove",onWindowStickMove);windowRef.removeEventListener?.("blur",releaseAllInput);
  restoreHeadAlpha?.();
  if(restorePreview)bridge.restore?.();else{pilot.reset();pilot.update({},0,0);}
  hud.remove();stopButton.remove();stick.remove();actions.remove();style.remove();
 }
 stopButton.addEventListener("click",()=>stop(true));
 windowRef.addEventListener?.("pagehide",()=>stop(true),{once:true});
 raf=windowRef.requestAnimationFrame(tick);
 const runtime=Object.freeze({ok:true,actorId:actor.id,controls:["analoginen läpinäkyvä ohjaussauva","Nouse","Lennä eteen","Laskeudu"],
  status:()=>({ok:running,...pilot.status()}),stop,
  // 2D map waypoint: set from a long-press on the map. Returns false for
  // an invalid point; the dragon then flies the planned route itself.
  // A null point CANCELS the journey: the map calls this with null for
  // its cancel button and on arrival, so the runtime must honour it
  // instead of silently ignoring it — in v4 the cancel removed the map
  // marker but the navigator kept flying the dragon (throttle 100%).
  setWaypoint(point){
   if(point==null){waypointNav.clear();return true;}
   if(!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
   const st=pilot.status().state;
   return !!waypointNav.setTarget({x:st.position[0],z:st.position[2]},{x:point.x,z:point.z});
  },
  waypoint:()=>waypointNav.status(),
  clearWaypoint(){waypointNav.clear();return true;},
  reset:()=>{elapsed=0;lastStamp=null;waypointNav.clear();const s=pilot.reset();lastState=s;return s;}});
 windowRef.AstralSeikkaFlightRuntime=runtime;
 return {ok:true,actorId:actor.id,mode:"shared-xyz-dragon",camera:"free-orbit-field"};
}
