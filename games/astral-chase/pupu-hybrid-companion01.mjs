/* PUPU-HYBRID01 — top-down projection of the live 3D terrain; no parallel maze grid. */
export const PUPU_HYBRID_BOUNDS=Object.freeze({minX:-10,maxX:10,minZ:-10,maxZ:10});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function worldToMap(point,bounds=PUPU_HYBRID_BOUNDS){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return null;
 return{x:(point.x-bounds.minX)/(bounds.maxX-bounds.minX),y:(point.z-bounds.minZ)/(bounds.maxZ-bounds.minZ)};
}
export function mapToWorld(point,bounds=PUPU_HYBRID_BOUNDS){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 return{x:bounds.minX+clamp(point.x,0,1)*(bounds.maxX-bounds.minX),z:bounds.minZ+clamp(point.y,0,1)*(bounds.maxZ-bounds.minZ)};
}
export function navigationDirection(player,target,{arrivalRadius=.42,slowRadius=1.6}={}){
 if(!player||!target||![player.x,player.z,target.x,target.z].every(Number.isFinite))return{x:0,z:0,arrived:false,distance:Infinity,valid:false};
 const dx=target.x-player.x,dz=target.z-player.z,distance=Math.hypot(dx,dz);
 if(distance<=Math.max(.05,arrivalRadius))return{x:0,z:0,arrived:true,distance,valid:true};
 const speed=clamp((distance-arrivalRadius)/Math.max(.1,slowRadius),.22,1);
 return{x:dx/distance*speed,z:dz/distance*speed,arrived:false,distance,valid:true};
}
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
.pupu-hybrid-panel{position:absolute;top:calc(env(safe-area-inset-top,0px) + 146px);right:10px;width:clamp(136px,22vw,210px);max-height:42vh;overflow:hidden;padding:8px;border:1px solid #ffffff50;border-radius:13px;background:#10232ddd;color:#f5f2e9;backdrop-filter:blur(8px);box-shadow:0 6px 24px #0006;font:12px system-ui,sans-serif;pointer-events:auto}
.pupu-hybrid-panel[hidden],.pupu-hybrid-toggle[hidden]{display:none}
.pupu-hybrid-panel header{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:6px;font-weight:800}
.pupu-hybrid-panel button,.pupu-hybrid-toggle{border:1px solid #ffffff55;border-radius:8px;background:#ffffff18;color:inherit;padding:5px 7px;font:inherit;touch-action:manipulation}
.pupu-hybrid-panel canvas{display:block;width:100%;aspect-ratio:4/3;border-radius:8px;background:#263b3b;touch-action:manipulation}
.pupu-hybrid-note{margin:6px 1px 5px;font-size:10px;line-height:1.35;opacity:.9}
.pupu-hybrid-actions{display:flex;justify-content:space-between;gap:5px}
.pupu-hybrid-actions button{flex:1}
.pupu-hybrid-toggle{position:absolute;top:calc(env(safe-area-inset-top,0px) + 146px);right:10px;z-index:8;pointer-events:auto;background:#10232df2}
@media(max-width:600px){.pupu-hybrid-panel{top:calc(env(safe-area-inset-top,0px) + 145px);right:8px;width:clamp(126px,39vw,154px);padding:6px}.pupu-hybrid-panel header{font-size:11px}.pupu-hybrid-note{font-size:9px}.pupu-hybrid-toggle{top:calc(env(safe-area-inset-top,0px) + 145px);right:8px}}
@media(max-height:500px){.pupu-hybrid-panel{top:calc(env(safe-area-inset-top,0px) + 132px);left:8px;right:auto;width:clamp(112px,20vw,132px);max-height:38vh;padding:5px}.pupu-hybrid-panel canvas{aspect-ratio:5/3}.pupu-hybrid-note{font-size:8px;margin:3px 1px}.pupu-hybrid-toggle{top:calc(env(safe-area-inset-top,0px) + 132px);left:8px;right:auto}}
`;
export function createPupuHybridCompanion({host,terrainHeight,onTarget=()=>{},onClear=()=>{},initiallyOpen=true}={}){
 if(!host||typeof terrainHeight!=="function")throw new TypeError("host and terrainHeight are required");
 const doc=host.ownerDocument||globalThis.document;if(!doc)throw new Error("A browser document is required");
 if(!doc.getElementById("pupu-hybrid-style")){const style=doc.createElement("style");style.id="pupu-hybrid-style";style.textContent=STYLE;doc.head.append(style);}
 const panel=doc.createElement("section");panel.className="pupu-hybrid-panel";panel.setAttribute("aria-label","Pupun apuikkuna");panel.hidden=!initiallyOpen;
 const toggle=doc.createElement("button");toggle.type="button";toggle.className="pupu-hybrid-toggle";toggle.textContent="Avaa apuri";toggle.hidden=initiallyOpen;toggle.setAttribute("aria-label","Avaa Pupun apuikkuna");
 const header=doc.createElement("header"),title=doc.createElement("span"),close=doc.createElement("button");
 title.textContent="🐇 Pupun apuikkuna";close.type="button";close.textContent="×";close.setAttribute("aria-label","Piilota apuikkuna");
 const canvas=doc.createElement("canvas");canvas.width=480;canvas.height=360;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Ylhäältä näkymä samasta kolmiulotteisesta maastosta");
 const note=doc.createElement("p");note.className="pupu-hybrid-note";note.textContent="Kartta näyttää saman 3D-maaston. Vinkit ovat ehdotuksia — sinä ohjaat.";
 const actions=doc.createElement("div");actions.className="pupu-hybrid-actions";const hintButton=doc.createElement("button");hintButton.type="button";hintButton.textContent="Anna vinkki";const clearButton=doc.createElement("button");clearButton.type="button";clearButton.textContent="Poista kohde";
 header.append(title,close);actions.append(hintButton,clearButton);panel.append(header,canvas,note,actions);host.append(toggle,panel);
 const ctx=canvas.getContext("2d");let latest=null,target=null,open=initiallyOpen,lastDraw=0;
 const setOpen=value=>{open=!!value;panel.hidden=!open;toggle.hidden=open;};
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
 function update(snapshot){latest=snapshot||null;const now=Date.now();if(now-lastDraw>=100){draw();lastDraw=now;}}
 function setHint(message){note.textContent=String(message||"Kartta näyttää saman 3D-maaston. Sinä ohjaat.");}
 function click(event){if(!latest)return;const rect=canvas.getBoundingClientRect();const point=mapToWorld({x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height});if(!point)return;const accepted=onTarget({...point});if(accepted===false){setHint("Tähän kohteeseen ei voi liikkua nykyisestä pelitilasta.");return;}target=point;setHint("Liikkumiskäsky annettu. Pupu lähtee kohti valittua kohdetta.");draw();}
 function giveHint(){const hint=nearestCarrotHint(latest?.player,latest?.carrots||[]);setHint(hint.text);}
 function clearTarget(){target=null;onClear();setHint("Liikkumiskäsky peruutettu. Sinä päätät reitin.");draw();}
 function completeTarget(){target=null;setHint("Kohde saavutettu. Hahmo pysähtyi.");draw();}
 const hide=()=>setOpen(false),show=()=>setOpen(true),escape=e=>{if(e.key==="Escape"&&open)hide();};
 close.addEventListener("click",hide);toggle.addEventListener("click",show);canvas.addEventListener("click",click);hintButton.addEventListener("click",giveHint);clearButton.addEventListener("click",clearTarget);doc.addEventListener("keydown",escape);
 return Object.freeze({element:panel,canvas,update,setOpen,setHint,clearTarget,completeTarget,getTarget:()=>target,destroy(){close.removeEventListener("click",hide);toggle.removeEventListener("click",show);canvas.removeEventListener("click",click);hintButton.removeEventListener("click",giveHint);clearButton.removeEventListener("click",clearTarget);doc.removeEventListener("keydown",escape);panel.remove();toggle.remove();}});
}
