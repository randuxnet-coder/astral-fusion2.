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
  const phase=2*Math.PI*seconds/1.25,localDrift=airborne?.08*seconds*.45:0,bob=airborne?.09*Math.sin(phase):0;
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
 const pilot=createSeikkaFlightPilot({bridge,camera,actorId:actor.id,origin,spawnPosition,framePoints});
 const canvas=documentRef.getElementById("astral-3d-canvas"),host=canvas?.parentElement;
 if(!host)return {ok:false,reason:"flight-canvas-unavailable"};
 const tr=(fi,en)=>documentRef.documentElement?.lang==="en"?en:fi;
 const panel=documentRef.createElement("section");panel.id="seikka-flight-controls";
 panel.setAttribute("role","group");panel.setAttribute("aria-label",tr("Lohikäärmeen kristallitehtävä","Dragon crystal quest"));
 panel.style.cssText="position:absolute;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:120;display:flex;flex-direction:column;align-items:center;gap:5px;max-width:calc(100% - 16px);padding:7px 9px;background:rgba(7,22,38,.92);border:1px solid #bca36e;border-radius:12px;color:#fff4d8;font:12px system-ui;box-sizing:border-box;touch-action:manipulation";
 const heading=documentRef.createElement("strong");heading.textContent=tr("🐉 Kristallien etsintä","🐉 Crystal hunt");
 const objective=documentRef.createElement("span");objective.textContent=tr("Kerää kolme kristallia ja tuo ne kotiin.","Collect three crystals and bring them home.");
 const status=documentRef.createElement("span");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 status.textContent=tr("Kiihdytä ja nosta lentoon.","Accelerate and climb to take off.");
 const controls=documentRef.createElement("div");controls.style.cssText="display:flex;flex-wrap:wrap;justify-content:center;gap:5px";
 panel.append(heading,objective,status,controls);
 const held={throttle:0,turn:0,lift:0},keys=new Set();
 const buttons=[[tr("Kaasu","Throttle"),"throttle",1],[tr("Vasen","Left"),"turn",-1],[tr("Nouse","Climb"),"lift",1],[tr("Laskeudu","Descend"),"lift",-1],[tr("Oikea","Right"),"turn",1]];
 for(const [label,axis,value] of buttons){
  const button=documentRef.createElement("button");button.type="button";button.textContent=label;
  button.style.cssText="min-width:58px;min-height:42px;padding:5px 8px;border:1px solid #d5bd85;border-radius:8px;background:#1a3b54;color:#fff;font:600 12px system-ui;touch-action:none";
  const down=event=>{event.preventDefault();event.stopPropagation();held[axis]=value;try{button.setPointerCapture(event.pointerId)}catch{}};
  const up=event=>{event.preventDefault();event.stopPropagation();if(held[axis]===value)held[axis]=0;};
  button.addEventListener("pointerdown",down);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(name,up);
  controls.append(button);
 }
 const stopButton=documentRef.createElement("button");stopButton.type="button";stopButton.textContent=tr("Palaa lähtöpaikkaan","Return to start");
 stopButton.style.cssText="min-height:34px;padding:4px 10px;border:1px solid #9a8b76;border-radius:8px;background:#26313a;color:#fff;font:12px system-ui";
 panel.append(stopButton);host.append(panel);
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
  const s=pilot.update(input(),dt,elapsed).state;
  const phase=s.phase==="takeoff"?tr("Lentoonlähtö","Takeoff"):s.phase==="climb"?tr("Nousu","Climb"):
   s.phase==="glide"?tr("Liito","Glide"):s.phase==="descent"?tr("Laskeutuminen","Descent"):
   s.phase==="landed"?tr("Maassa","Landed"):tr("Kiihdytys","Acceleration");
  const quest=questRuntime?.step?.(s.position,{landed:!s.airborne&&(s.phase==="landed"||s.phase==="grounded")})||null;
  const cargo=quest?" · 💎 "+quest.collected+"/"+quest.total:"";
  const questText=quest?(quest.complete?tr("Kristallit toimitettu kotiin! 🏠","Crystals delivered home! 🏠"):
   tr("Kerää kaikki kristallit","Collect every crystal")+cargo+(quest.remaining.length?tr(" · etsi taivaalta"," · search the sky"):tr(" · palaa kotiin ja laskeudu"," · return home and land"))):"";
  status.textContent=phase+" · "+tr("nopeus ","speed ")+s.speed.toFixed(1)+" · "+tr("korkeus ","altitude ")+
   Math.max(0,s.position[1]-s.groundY).toFixed(1)+(questText?" · "+questText:"");
  raf=windowRef.requestAnimationFrame(tick);
 }
 function stop(restorePreview=true){
  if(!running)return;running=false;if(raf)windowRef.cancelAnimationFrame?.(raf);
  documentRef.removeEventListener("keydown",onKey);documentRef.removeEventListener("keyup",offKey);
  if(restorePreview)bridge.restore?.();else{pilot.reset();pilot.update({},0,0);}
  panel.remove();
 }
 stopButton.addEventListener("click",()=>stop(false));
 windowRef.addEventListener?.("pagehide",()=>stop(true),{once:true});
 raf=windowRef.requestAnimationFrame(tick);
 const runtime=Object.freeze({ok:true,actorId:actor.id,controls:["Kaasu","Vasen","Nouse","Laskeudu","Oikea"],
  status:()=>({ok:running,...pilot.status()}),stop,reset:()=>{elapsed=0;lastStamp=null;return pilot.reset();}});
 windowRef.AstralSeikkaFlightRuntime=runtime;
 return {ok:true,actorId:actor.id,mode:"shared-xyz-dragon",camera:"free-orbit-field"};
}
