/**
 * Seikka Flight Runtime 01 — binds the existing flight-training model to the
 * existing Liitutaulu dragon actor and free-orbit 3D camera.
 */
import { createFlightState, stepFlight } from "./flight-training.mjs";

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
 camera.enable(true);
 if(!camera.frameUfo(framePoints))return {ok:false,reason:"free-camera-frame-failed"};
 try{windowRef.AstralViewModesD14A?.setMode?.("follow");}catch{/* overview framing stays if follow is unavailable */}
 const pilot=createSeikkaFlightPilot({bridge,camera,actorId:actor.id,origin,spawnPosition,framePoints});
 const canvas=documentRef.getElementById("astral-3d-canvas"),host=canvas?.parentElement;
 if(!host)return {ok:false,reason:"flight-canvas-unavailable"};
 const tr=(fi,en)=>documentRef.documentElement?.lang==="en"?en:fi;
 const style=documentRef.createElement("style");style.id="seikka-flight-control-style";
 style.textContent=`
 #seikka-flight-hud{position:absolute;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:120;max-width:min(70vw,330px);padding:7px 11px;border:1px solid #ffffff50;border-radius:999px;background:#10232d55;color:#fff;text-shadow:0 1px 3px #000b;font:12px/1.35 system-ui;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);pointer-events:none}
 #seikka-flight-hud strong{display:block;font-size:12px}
 #seikka-flight-hud span{opacity:.9}
 #seikka-flight-stop{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:121;width:36px;height:36px;border:1px solid #ffffff66;border-radius:50%;background:#10232d55;color:#fff;font:18px system-ui;backdrop-filter:blur(4px);touch-action:manipulation}
 #seikka-flight-stick{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 14px);z-index:121;width:104px;height:104px;border:1px solid #ffffff66;border-radius:50%;background:#10232d48;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:grid;place-items:center;touch-action:none;opacity:.82}
 #seikka-flight-stick:before{content:"";position:absolute;inset:23%;border:1px solid #ffffff44;border-radius:50%}
 #seikka-flight-knob{position:absolute;width:42px;height:42px;border:1px solid #ffffff99;border-radius:50%;background:#d8e6d788;box-shadow:0 2px 8px #0005;pointer-events:none}
 #seikka-flight-actions{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 22px);z-index:121;display:flex;flex-direction:column;gap:10px;align-items:center}
 #seikka-flight-actions button{width:58px;height:58px;border:1px solid #ffffff66;border-radius:50%;background:#10232d55;color:#fff;text-shadow:0 1px 3px #000b;font:700 22px system-ui;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);touch-action:none;opacity:.82}
 #seikka-flight-actions button:active,#seikka-flight-stick:active{background:#315c6b88}
 @media(max-width:420px){#seikka-flight-stick{width:88px;height:88px}#seikka-flight-knob{width:36px;height:36px}#seikka-flight-actions button{width:52px;height:52px}}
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
 const climb=documentRef.createElement("button");climb.type="button";climb.textContent="↑";climb.setAttribute("aria-label",tr("Nouse","Climb"));
 const descend=documentRef.createElement("button");descend.type="button";descend.textContent="↓";descend.setAttribute("aria-label",tr("Laskeudu","Descend"));
 actions.append(climb,descend);host.append(hud,stopButton,stick,actions);
 const held={throttle:0,turn:0,lift:0},keys=new Set();
 let stickPointer=null;
 const setStick=event=>{
  const r=stick.getBoundingClientRect(),dx=(event.clientX-(r.left+r.width/2))/(r.width*.34),dy=(event.clientY-(r.top+r.height/2))/(r.height*.34);
  const x=clamp(dx,-1,1),y=clamp(dy,-1,1);held.turn=x;held.throttle=Math.max(0,-y);
  knob.style.transform="translate("+Math.round(x*30)+"px,"+Math.round(y*30)+"px)";
 };
 stick.addEventListener("pointerdown",event=>{event.preventDefault();stickPointer=event.pointerId;try{stick.setPointerCapture(event.pointerId);}catch{/* capture unavailable: window fallback keeps the stick live */}setStick(event);});
 stick.addEventListener("pointermove",event=>{if(event.pointerId===stickPointer)setStick(event);});
 const releaseStick=event=>{if(event.pointerId!==stickPointer)return;stickPointer=null;held.turn=0;held.throttle=0;knob.style.transform="translate(0,0)";};
 stick.addEventListener("pointerup",releaseStick);stick.addEventListener("pointercancel",releaseStick);stick.addEventListener("lostpointercapture",releaseStick);
 const onWindowStickMove=event=>{if(event.pointerId===stickPointer)setStick(event);};
 windowRef.addEventListener("pointermove",onWindowStickMove);
 const bindLift=(button,value)=>{const down=event=>{event.preventDefault();held.lift=value;try{button.setPointerCapture(event.pointerId)}catch{}};const up=()=>{if(held.lift===value)held.lift=0;};button.addEventListener("pointerdown",down);["pointerup","pointercancel","lostpointercapture"].forEach(name=>button.addEventListener(name,up));};
 bindLift(climb,1);bindLift(descend,-1);
 const input=()=>({throttle:Math.max(held.throttle,keys.has("w")||keys.has("arrowup")&&keys.has("shift")?1:0),
  turn:clamp(held.turn+(keys.has("a")||keys.has("arrowleft")?-1:0)+(keys.has("d")||keys.has("arrowright")?1:0),-1,1),
  lift:clamp(held.lift+(keys.has("arrowup")&&!keys.has("shift")?1:0)+(keys.has("arrowdown")?-1:0),-1,1)});
 const onKey=event=>{const key=String(event.key||"").toLowerCase();if(["w","a","d","arrowup","arrowdown","arrowleft","arrowright"].includes(key)){keys.add(key);event.preventDefault();}};
 const offKey=event=>keys.delete(String(event.key||"").toLowerCase());
 documentRef.addEventListener("keydown",onKey);documentRef.addEventListener("keyup",offKey);
 let running=true,raf=0,lastStamp=null,elapsed=0;
 function tick(stamp){
  if(!running)return;
  const dt=lastStamp==null?0:Math.min(.05,Math.max(0,(stamp-lastStamp)/1000));lastStamp=stamp;elapsed+=dt;
  const inp=input(),s=pilot.update(inp,dt,elapsed).state;
  const phase=s.phase==="takeoff"?tr("Lentoonlähtö","Takeoff"):s.phase==="climb"?tr("Nousu","Climb"):
   s.phase==="glide"?tr("Liito","Glide"):s.phase==="descent"?tr("Laskeutuminen","Descent"):
   s.phase==="landed"?tr("Maassa","Landed"):tr("Kiihdytys","Acceleration");
  const quest=questRuntime?.step?.(s.position,{landed:!s.airborne&&(s.phase==="landed"||s.phase==="grounded")})||null;
  const cargo=quest?" · 💎 "+quest.collected+"/"+quest.total:"";
  const questText=quest?(quest.complete?tr("Kristallit toimitettu kotiin! 🏠","Crystals delivered home! 🏠"):
   tr("Kerää kaikki kristallit","Collect every crystal")+cargo+(quest.remaining.length?tr(" · etsi taivaalta"," · search the sky"):tr(" · palaa kotiin ja laskeudu"," · return home and land"))):"";
  status.textContent=tr("Nopeus ","Speed ")+s.speed.toFixed(1)+" · "+tr("Kaasu ","Throttle ")+Math.round(inp.throttle*100)+"% · "+tr("Korkeus ","Altitude ")+
   Math.max(0,s.position[1]-s.groundY).toFixed(1)+" · 💎 "+(quest?.collected||0)+"/3 · "+(quest?.complete?tr("Kotona!","Home!"):questText||phase);
  raf=windowRef.requestAnimationFrame(tick);
 }
 function stop(restorePreview=true){
  if(!running)return;running=false;if(raf)windowRef.cancelAnimationFrame?.(raf);
  documentRef.removeEventListener("keydown",onKey);documentRef.removeEventListener("keyup",offKey);windowRef.removeEventListener("pointermove",onWindowStickMove);
  if(restorePreview)bridge.restore?.();else{pilot.reset();pilot.update({},0,0);}
  hud.remove();stopButton.remove();stick.remove();actions.remove();style.remove();
 }
 stopButton.addEventListener("click",()=>stop(true));
 windowRef.addEventListener?.("pagehide",()=>stop(true),{once:true});
 raf=windowRef.requestAnimationFrame(tick);
 const runtime=Object.freeze({ok:true,actorId:actor.id,controls:["analoginen läpinäkyvä ohjaussauva","Nouse","Laskeudu"],
  status:()=>({ok:running,...pilot.status()}),stop,reset:()=>{elapsed=0;lastStamp=null;return pilot.reset();}});
 windowRef.AstralSeikkaFlightRuntime=runtime;
 return {ok:true,actorId:actor.id,mode:"shared-xyz-dragon",camera:"free-orbit-field"};
}
