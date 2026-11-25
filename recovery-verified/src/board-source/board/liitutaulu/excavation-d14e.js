/* Astral D14e: conserved bank-volume spoil for the existing rabbit's D08f shaft and buried tube.
 * No soil disappears into walls; 20% loose-volume expansion is a selectable MODEL ASSUMPTION,
 * not an observed soil property. No independent animation clock or new 3D renderer. */
(()=>{'use strict';
if(window.AstralExcavationD14E)return;
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const KEY='astral.excavation.d14e.v1',MAX_SWELL=.7;
let swell=.2,monitor=null;
try{const value=JSON.parse(localStorage.getItem(KEY)||'null');if(Number.isFinite(value?.swell))swell=clamp(value.swell,0,MAX_SWELL);}catch(_){}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({swell}));return true}catch(_){return false}}
function geometry(){
 const rabbit=window.AstralRabbitTunnelD08f,status=rabbit?.status?.(),mouth=rabbit?.mouth?.();
 if(!status?.active||!mouth||mouth.length!==3||!mouth.every(Number.isFinite))return null;
 const progress=clamp(status.progress||0,0,1),opening=clamp(status.opening||0,0,.165);
 const depth=.38*progress,length=progress>.48?.5*smooth((progress-.48)/.52):0;
 const tubeRadius=length>0?Math.max(.04,opening*.89):0;
 return{mouth:mouth.slice(),opening,depth,length,tubeRadius,progress,
  phase:status.phase,globalTime:status.seconds+(status.stageStart||0)};
}
function smooth(value){const t=clamp(value,0,1);return t*t*(3-2*t);}
function balance(){
 const g=geometry();
 if(!g)return{active:false,excavatedBank:0,spoilBank:0,spoilLoose:0,
  retainedWallBank:0,unaccountedBank:0,swelling:swell};
 const shaft=PI*g.opening*g.opening*g.depth;
 const tube=PI*g.tubeRadius*g.tubeRadius*g.length;
 // The tube begins at the shaft wall and partly overlaps the shaft.
 // This is a bounded geometric UNION estimate, not soil-mechanics validation.
 const overlap=g.length>0?PI*g.tubeRadius*g.tubeRadius*Math.min(g.length,g.opening)*.35:0;
 const excavation=Math.max(0,shaft+tube-overlap);
 const wall=0,stockpile=excavation-wall; // never silently compact excavated mass in walls.
 return{active:true,phase:g.phase,globalTime:g.globalTime,
  excavatedBank:excavation,shaftBank:shaft,tubeBank:tube,
  overlapBank:overlap,spoilBank:stockpile,spoilLoose:stockpile*(1+swell),
  retainedWallBank:wall,unaccountedBank:excavation-stockpile-wall,
  swelling:swell,opening:g.opening,depth:g.depth,length:g.length,
  source:'D08f actual shaft and tube geometric approximation'};
}
function triangle(a,b,c,col){return{v:[a,b,c],c:col}}
function polygons(){
 const g=geometry(),b=balance();if(!g||b.spoilLoose<.00000001)return[];
 const [mx,my,mz]=g.mouth;
 const cx=mx-.59,cz=mz-.34,R=.44;
 const ground=window.AstralTerrainD14B?.sample?.(cx,cz);
 const y=Number.isFinite(ground)?ground:my;
 const height=3*b.spoilLoose/(PI*R*R);
 if(!Number.isFinite(height)||height>1.2)return[];
 const peak=[cx,y+height,cz],faces=[],col=[.39,.26,.16],ring=32;
 // A volume-controlled cone with height derived from the same excavated material.
 for(let i=0;i<ring;i++){
  const a=TAU*i/ring,c=TAU*(i+1)/ring;
  const p=[cx+R*Math.cos(a),y,cz+R*Math.sin(a)];
  const q=[cx+R*Math.cos(c),y,cz+R*Math.sin(c)];
  faces.push(triangle(peak,p,q,col));
 }
 return faces;
}
function setSwelling(value){
 if(!Number.isFinite(value)||value<0||value>MAX_SWELL)return false;
 swell=value;persist();window.AstralAnimationBridge?.invalidate?.();update();return true;
}
function update(){
 if(!monitor?.isConnected)return;
 const b=balance();
 monitor.textContent=!b.active?
 tr('Kaivamista ei vielä käynnistetty.','Digging has not started.'):
 tr('Kaivettu: ','Excavated: ')+b.excavatedBank.toFixed(4)+' XYZ³ · '+
 tr('Kasaan: ','Spoil heap: ')+b.spoilLoose.toFixed(4)+' XYZ³ · '+
 tr('Seiniin: 0 · Tasevirhe: ','To walls: 0 · Ledger error: ')+b.unaccountedBank.toFixed(6);
}
function render(parent){
 const d=document.createElement('details'),head=document.createElement('summary');
 head.textContent=tr('⛏ Kaivumassat ja ainetase','⛏ Excavation spoil and ledger');d.append(head);
 const note=document.createElement('p');note.className='anim-note';
 note.textContent=tr(
 'Poistettu maa kasataan tunnelin ulkopuolelle. Seiniin ei tiivistetä mitään automaattisesti. Tilavuus perustuu onkalon geometriamalliin; irtomaan paisuminen on säädettävä oletus, ei mitattu maaperäominaisuus.',
 'Excavated ground goes to an external pile. Nothing is automatically compacted into walls. Volumes are estimated from modelled cavities; loose-soil swelling is an editable assumption.');
 d.append(note);
 const label=document.createElement('label');
 label.style.cssText='display:flex;gap:8px;align-items:center';
 const title=document.createElement('span');title.textContent=tr('Irtomaan lisätilavuus','Loose soil swell');
 const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='.7';slider.step='.05';slider.value=String(swell);
 const output=document.createElement('output');output.textContent=Math.round(swell*100)+' %';
 slider.oninput=()=>{setSwelling(Number(slider.value));output.textContent=Math.round(swell*100)+' %';};
 label.append(title,slider,output);d.append(label);
 const info=document.createElement('p');info.className='anim-note';info.setAttribute('role','status');
 d.append(info);parent.append(d);monitor=info;update();
 return d;
}
window.AstralExcavationD14E=Object.freeze({version:'D14e',geometry,balance,polygons,
 setSwelling,render,update,status:()=>({swell,...balance()})});
})();
