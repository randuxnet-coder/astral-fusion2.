/* PUPU-HYBRID01 — top-down projection of the live 3D terrain; no parallel maze grid. */
export const PUPU_HYBRID_BOUNDS=Object.freeze({minX:-10,maxX:10,minZ:-10,maxZ:10});
export const PUPU_COMPANION_STORAGE_KEY="astral.pupu.helper.v1";
export function readPupuCompanionPreferences(storage){
 const fallback={corner:0,width:null,height:null,minimized:false,open:null};
 try{
  const raw=storage?.getItem?.(PUPU_COMPANION_STORAGE_KEY);if(!raw)return fallback;
  const value=JSON.parse(raw);if(!value||typeof value!=="object")return fallback;
  return{corner:Number.isInteger(value.corner)&&value.corner>=0&&value.corner<=3?value.corner:0,
   width:Number.isFinite(value.width)?clamp(value.width,126,720):null,
   height:Number.isFinite(value.height)?clamp(value.height,140,900):null,
   minimized:value.minimized===true,open:typeof value.open==="boolean"?value.open:true};
 }catch(_){return fallback;}
}
export function writePupuCompanionPreferences(storage,value){
 try{storage?.setItem?.(PUPU_COMPANION_STORAGE_KEY,JSON.stringify({
  corner:Number.isInteger(value?.corner)?((value.corner%4)+4)%4:0,
  width:Number.isFinite(value?.width)?clamp(value.width,126,720):null,
  height:Number.isFinite(value?.height)?clamp(value.height,140,900):null,
  minimized:value?.minimized===true,open:value?.open!==false
 }));return true;}catch(_){return false;}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function worldToMap(point,bounds=PUPU_HYBRID_BOUNDS){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return null;
 return{x:(point.x-bounds.minX)/(bounds.maxX-bounds.minX),y:(point.z-bounds.minZ)/(bounds.maxZ-bounds.minZ)};
}
export function mapToWorld(point,bounds=PUPU_HYBRID_BOUNDS){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 return{x:bounds.minX+clamp(point.x,0,1)*(bounds.maxX-bounds.minX),z:bounds.minZ+clamp(point.y,0,1)*(bounds.maxZ-bounds.minZ)};
}
export function resolveTargetDirection(player,target,arrivalRadius=.42){if(!player||!target||![player.x,player.z,target.x,target.z].every(Number.isFinite))return null;const dx=target.x-player.x,dz=target.z-player.z,distance=Math.hypot(dx,dz);if(distance<=Math.max(.05,arrivalRadius))return null;return{x:dx/distance,z:dz/distance,distance};}
export function nearestCarrotHint(player,carrots=[]){
 if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.z))return{ok:false,text:"Pupun sijaintia ei vielä tunneta."};
 const available=carrots.filter(c=>c&&!c.got&&Number.isFinite(c.x)&&Number.isFinite(c.z));
 if(!available.length)return{ok:true,done:true,text:"Kaikki porkkanat on kerätty. Hienoa!"};
 const target=available.map(c=>({...c,distance:Math.hypot(c.x-player.x,c.z-player.z)})).sort((a,b)=>a.distance-b.distance)[0];
 const dx=target.x-player.x,dz=target.z-player.z;
 let direction="";
 if(Math.abs(dz)>.25)direction+=dz<0?"pohjoiseen":"etelään";
 if(Math.abs(dx)>.25)direction+=(direction?" ":"")+(dx<0?"länteen":"itään");
 if(!direction)direction="lähellä";
 return{ok:true,done:false,id:target.id,target:{x:target.x,z:target.z},distance:target.distance,direction,text:"Lähin porkkana on noin "+target.distance.toFixed(1)+" metrin päässä "+direction+". Sinä ohjaat pupua."};
}
export function sampleTerrainProjection(terrainHeight,{columns=32,rows=24,bounds=PUPU_HYBRID_BOUNDS}={}){
 if(typeof terrainHeight!=="function")throw new TypeError("terrainHeight must be a function");
 const samples=[];
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const x=bounds.minX+(col+.5)/columns*(bounds.maxX-bounds.minX);
  const z=bounds.minZ+(row+.5)/rows*(bounds.maxZ-bounds.minZ);
  const height=terrainHeight(x,z);
  samples.push({x,z,height:Number.isFinite(height)?height:null});
 }
 return samples;
}
const STYLE=`
.pupu-hybrid-host{position:absolute;inset:0;z-index:8;pointer-events:none}
.pupu-hybrid-panel{position:absolute;top:calc(env(safe-area-inset-top,0px) + 146px);right:10px;width:clamp(136px,22vw,210px);max-height:calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 164px);overflow:auto;padding:8px 8px 25px;border:1px solid #ffffff50;border-radius:13px;background:#10232ddd;color:#f5f2e9;backdrop-filter:blur(8px);box-shadow:0 6px 24px #0006;font:12px system-ui,sans-serif;pointer-events:auto;box-sizing:border-box}
.pupu-hybrid-panel[hidden],.pupu-hybrid-toggle[hidden]{display:none}
.pupu-hybrid-panel.pupu-hybrid-minimized canvas,.pupu-hybrid-panel.pupu-hybrid-minimized .pupu-hybrid-actions,.pupu-hybrid-panel.pupu-hybrid-minimized .pupu-hybrid-resize{display:none!important}
.pupu-hybrid-panel.pupu-hybrid-minimized .pupu-hybrid-note{margin:2px 1px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px}
.pupu-hybrid-panel header{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:6px;font-weight:800;cursor:move;touch-action:none;user-select:none}
.pupu-hybrid-panel button,.pupu-hybrid-toggle{border:1px solid #ffffff55;border-radius:8px;background:#ffffff18;color:inherit;padding:5px 7px;font:inherit;touch-action:manipulation}
.pupu-hybrid-panel canvas{display:block;width:100%;aspect-ratio:4/3;border-radius:8px;background:#263b3b;touch-action:manipulation}
.pupu-hybrid-note{margin:6px 1px 5px;font-size:10px;line-height:1.35;opacity:.9}
.pupu-hybrid-actions{display:flex;justify-content:space-between;gap:5px}
.pupu-hybrid-actions button{flex:1}
.pupu-hybrid-toggle{position:absolute;top:calc(env(safe-area-inset-top,0px) + 146px);right:10px;z-index:8;pointer-events:auto;background:#10232df2}
.pupu-hybrid-resize{position:absolute;right:2px;bottom:2px;width:22px;height:22px;padding:0!important;border:0!important;background:transparent!important;cursor:nwse-resize;touch-action:none;font-size:17px!important;line-height:20px!important}
@media(max-width:600px){.pupu-hybrid-panel{top:calc(env(safe-area-inset-top,0px) + 145px);right:8px;width:clamp(126px,39vw,154px);padding:6px 6px 24px}.pupu-hybrid-panel header{font-size:11px}.pupu-hybrid-note{font-size:9px}.pupu-hybrid-toggle{top:calc(env(safe-area-inset-top,0px) + 145px);right:8px}}
@media(max-height:500px){.pupu-hybrid-panel{top:calc(env(safe-area-inset-top,0px) + 132px);left:8px;right:auto;width:clamp(112px,20vw,132px);max-height:calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 145px);padding:5px 5px 22px}.pupu-hybrid-panel canvas{aspect-ratio:5/3}.pupu-hybrid-note{font-size:8px;margin:3px 1px}.pupu-hybrid-toggle{top:calc(env(safe-area-inset-top,0px) + 132px);left:8px;right:auto}}
`;
export function createPupuHybridCompanion({host,terrainHeight,onTarget=()=>{},initiallyOpen=true}={}){
 if(!host||typeof terrainHeight!=="function")throw new TypeError("host and terrainHeight are required");
 const doc=host.ownerDocument||globalThis.document;if(!doc)throw new Error("A browser document is required");
 if(!doc.getElementById("pupu-hybrid-style")){const style=doc.createElement("style");style.id="pupu-hybrid-style";style.textContent=STYLE;doc.head.append(style);}
 const panel=doc.createElement("section");panel.className="pupu-hybrid-panel";panel.setAttribute("aria-label","Pupun apuikkuna");panel.hidden=!initiallyOpen;
 const toggle=doc.createElement("button");toggle.type="button";toggle.className="pupu-hybrid-toggle";toggle.textContent="Avaa apuri";toggle.hidden=initiallyOpen;toggle.setAttribute("aria-label","Avaa Pupun apuikkuna");
 const header=doc.createElement("header"),title=doc.createElement("span"),positionButton=doc.createElement("button"),minimizeButton=doc.createElement("button"),close=doc.createElement("button");
 title.textContent="🐇 Pupun apuikkuna";positionButton.type="button";positionButton.textContent="Sijainti";positionButton.setAttribute("aria-label","Siirrä apuikkuna seuraavaan kulmaan");minimizeButton.type="button";minimizeButton.textContent="−";minimizeButton.setAttribute("aria-label","Pienennä apuikkuna");close.type="button";close.textContent="×";close.setAttribute("aria-label","Piilota apuikkuna");
 const canvas=doc.createElement("canvas");canvas.width=480;canvas.height=360;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Ylhäältä näkymä samasta kolmiulotteisesta maastosta");
 const note=doc.createElement("p");note.className="pupu-hybrid-note";note.textContent="Kartta ja 3D ovat sama maailma. Vedä otsikosta siirtääksesi; kulmakahvasta muutat kokoa. Sinä päätät.";
 const actions=doc.createElement("div");actions.className="pupu-hybrid-actions";const hintButton=doc.createElement("button");hintButton.type="button";hintButton.textContent="Anna vinkki";const clearButton=doc.createElement("button");clearButton.type="button";clearButton.textContent="Pysäytä";clearButton.setAttribute("aria-label","Pysäytä pupun automaattinen liike");const resizeHandle=doc.createElement("button");resizeHandle.type="button";resizeHandle.className="pupu-hybrid-resize";resizeHandle.textContent="◢";resizeHandle.setAttribute("aria-label","Muuta apuikkunan kokoa");
 header.append(title,positionButton,minimizeButton,close);actions.append(hintButton,clearButton);panel.append(header,canvas,note,actions,resizeHandle);host.append(toggle,panel);
 let storage=null;try{storage=globalThis.localStorage;}catch(_){}
 const prefs=readPupuCompanionPreferences(storage);
 const ctx=canvas.getContext("2d");let latest=null,target=null,open=typeof prefs.open==="boolean"?prefs.open:initiallyOpen,lastDraw=0,corner=prefs.corner||0,drag=null,resize=null,minimized=!!prefs.minimized;
 if(prefs.width)panel.style.width=prefs.width+"px";if(prefs.height)panel.style.height=prefs.height+"px";
 panel.classList.toggle("pupu-hybrid-minimized",minimized);panel.hidden=!open;toggle.hidden=open;
 const persist=()=>writePupuCompanionPreferences(storage,{corner,width:parseFloat(panel.style.width)||panel.getBoundingClientRect().width||prefs.width,height:parseFloat(panel.style.height)||panel.getBoundingClientRect().height||prefs.height,minimized,open});
 const hostRect=()=>host.getBoundingClientRect();
 const clampPanel=()=>{const r=hostRect(),p=panel.getBoundingClientRect(),left=clamp(p.left-r.left,8,Math.max(8,r.width-p.width-8)),top=clamp(p.top-r.top,8,Math.max(8,r.height-p.height-8));panel.style.left=left+"px";panel.style.top=top+"px";panel.style.right="auto";panel.style.bottom="auto";};
 const placeCorner=index=>{corner=(index+4)%4;const r=hostRect(),p=panel.getBoundingClientRect(),left=corner%2?8:Math.max(8,r.width-p.width-8),top=corner<2?Math.min(r.height-p.height-8,146):Math.max(8,r.height-p.height-8);panel.style.left=left+"px";panel.style.top=top+"px";panel.style.right="auto";panel.style.bottom="auto";};
 const setOpen=value=>{open=!!value;panel.hidden=!open;toggle.hidden=open;if(open&&panel.style.left==="")placeCorner(corner);};
 function setOpenAndPersist(value){setOpen(value);persist();}
 function draw(){
  if(!ctx||!latest)return;
  const w=canvas.width,h=canvas.height,b=PUPU_HYBRID_BOUNDS,cols=40,rows=30;
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#233b3d";ctx.fillRect(0,0,w,h);
  const cellW=w/cols,cellH=h/rows;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const x=b.minX+(col+.5)/cols*(b.maxX-b.minX),z=b.minZ+(row+.5)/rows*(b.maxZ-b.minZ),v=terrainHeight(x,z);
   const t=Number.isFinite(v)?clamp((v+.15)/2.5,0,1):0;
   const r=Math.round(32+48*t),g=Math.round(65+92*t),bl=Math.round(58+50*t);
   ctx.fillStyle="rgb("+r+" "+g+" "+bl+")";ctx.fillRect(col*cellW,row*cellH,cellW+1,cellH+1);
  }
  const px=p=>({x:(p.x-b.minX)/(b.maxX-b.minX)*w,y:(p.z-b.minZ)/(b.maxZ-b.minZ)*h});
  for(const burrow of latest.burrows||[]){const p=px(burrow);ctx.fillStyle="#182326";ctx.strokeStyle="#d6b98c";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,7,5,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  for(const carrot of latest.carrots||[])if(!carrot.got){const p=px(carrot);ctx.fillStyle="#ff9a37";ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff0bd";ctx.lineWidth=1;ctx.stroke();}
  if(target){const p=px(target);ctx.strokeStyle="#ffe28a";ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.stroke();}
  if(latest.player){const p=px(latest.player);ctx.fillStyle="#f8f5e9";ctx.strokeStyle="#193039";ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,7,0,Math.PI*2);ctx.fill();ctx.stroke();const yaw=Number(latest.player.yaw)||0;ctx.strokeStyle="#f8f5e9";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.sin(yaw)*17,p.y+Math.cos(yaw)*17);ctx.stroke();}
 }
 function update(snapshot){latest=snapshot||null;if(minimized&&latest?.player){const yaw=Number(latest.player.yaw)||0;const dirs=["↓ etelä","↘ kaakko","→ itä","↗ koillinen","↑ pohjoinen","↖ luode","← länsi","↙ lounas"];const index=((Math.round(yaw/(Math.PI/4))+8)%8);note.textContent="Pupun suunta: "+dirs[index];}const now=Date.now();if(!minimized&&now-lastDraw>=100){draw();lastDraw=now;}}
 function setHint(message){note.textContent=String(message||"Kartta näyttää saman 3D-maaston. Sinä ohjaat.");}
 function click(event){if(!latest)return;const rect=canvas.getBoundingClientRect();const point=mapToWorld({x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height});if(!point)return;target=point;setHint("Pupu saa nyt suuntakomennon kohti merkittyä kohdetta. Voit ohittaa sen omilla ohjaimilla.");onTarget({...point});draw();}
 function giveHint(){const hint=nearestCarrotHint(latest?.player,latest?.carrots||[]);setHint(hint.text);}
 function clearTarget(){target=null;setHint("Liike pysäytetty. Sinä päätät seuraavan suunnan.");onTarget(null);draw();}
 const setMinimized=value=>{minimized=!!value;panel.classList.toggle("pupu-hybrid-minimized",minimized);minimizeButton.textContent=minimized?"＋":"−";minimizeButton.setAttribute("aria-label",minimized?"Palauta apuikkuna":"Pienennä apuikkuna");persist();};
 minimizeButton.textContent=minimized?"＋":"−";minimizeButton.setAttribute("aria-label",minimized?"Palauta apuikkuna":"Pienennä apuikkuna");
 const hide=()=>setOpenAndPersist(false),show=()=>setOpenAndPersist(true),escape=e=>{if(e.key==="Escape"&&open)hide();};
 const dragStart=e=>{if(e.target.closest("button"))return;e.preventDefault();const r=panel.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};header.setPointerCapture(e.pointerId);};
 const dragMove=e=>{if(!drag||drag.id!==e.pointerId)return;const r=hostRect(),p=panel.getBoundingClientRect();panel.style.left=clamp(drag.left-r.left+e.clientX-drag.x,8,Math.max(8,r.width-p.width-8))+"px";panel.style.top=clamp(drag.top-r.top+e.clientY-drag.y,8,Math.max(8,r.height-p.height-8))+"px";panel.style.right="auto";panel.style.bottom="auto";};
 const dragEnd=e=>{if(drag&&drag.id===e.pointerId){drag=null;persist();}};
 const resizeStart=e=>{e.preventDefault();e.stopPropagation();const r=panel.getBoundingClientRect();resize={id:e.pointerId,x:e.clientX,y:e.clientY,width:r.width,height:r.height};resizeHandle.setPointerCapture(e.pointerId);};
 const resizeMove=e=>{if(!resize||resize.id!==e.pointerId)return;const r=hostRect();panel.style.width=clamp(resize.width+e.clientX-resize.x,126,Math.max(126,r.width-16))+"px";panel.style.height=clamp(resize.height+e.clientY-resize.y,140,Math.max(140,r.height-16))+"px";panel.style.maxHeight="calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 16px)";clampPanel();};
 const resizeEnd=e=>{if(resize&&resize.id===e.pointerId){resize=null;persist();}};
 if(open)placeCorner(corner);
 const cyclePosition=()=>{placeCorner(corner+1);persist();};
 const minimizeClick=()=>setMinimized(!minimized);
 close.addEventListener("click",hide);toggle.addEventListener("click",show);minimizeButton.addEventListener("click",minimizeClick);canvas.addEventListener("click",click);hintButton.addEventListener("click",giveHint);clearButton.addEventListener("click",clearTarget);positionButton.addEventListener("click",cyclePosition);header.addEventListener("pointerdown",dragStart);header.addEventListener("pointermove",dragMove);header.addEventListener("pointerup",dragEnd);header.addEventListener("pointercancel",dragEnd);resizeHandle.addEventListener("pointerdown",resizeStart);resizeHandle.addEventListener("pointermove",resizeMove);resizeHandle.addEventListener("pointerup",resizeEnd);resizeHandle.addEventListener("pointercancel",resizeEnd);doc.addEventListener("keydown",escape);globalThis.addEventListener?.("resize",clampPanel);
 return Object.freeze({element:panel,canvas,update,setOpen:setOpenAndPersist,setHint,clearTarget,getTarget:()=>target,setMinimized,destroy(){close.removeEventListener("click",hide);toggle.removeEventListener("click",show);canvas.removeEventListener("click",click);hintButton.removeEventListener("click",giveHint);clearButton.removeEventListener("click",clearTarget);positionButton.removeEventListener("click",cyclePosition);minimizeButton.removeEventListener("click",minimizeClick);header.removeEventListener("pointerdown",dragStart);header.removeEventListener("pointermove",dragMove);header.removeEventListener("pointerup",dragEnd);header.removeEventListener("pointercancel",dragEnd);resizeHandle.removeEventListener("pointerdown",resizeStart);resizeHandle.removeEventListener("pointermove",resizeMove);resizeHandle.removeEventListener("pointerup",resizeEnd);resizeHandle.removeEventListener("pointercancel",resizeEnd);doc.removeEventListener("keydown",escape);globalThis.removeEventListener?.("resize",clampPanel);panel.remove();toggle.remove();}});
}
