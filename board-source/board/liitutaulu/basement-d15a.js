/* ASTRAL D15a — Keller foundation scale model / illustrative only.
 * 1 Astral XYZ = 1 metre IN THIS ISOLATED WORKSPACE ONLY.
 * This is NOT a structural design, rebar schedule, pour plan, building permit drawing
 * or geotechnical validation. Materials and example dimensions require signed designs.
 * No new renderer, animation clock, canvas, or physics solver. */
(()=>{'use strict';
if(window.AstralBasementD15A)return;
const en=()=>document.documentElement.lang==='en',tr=(fi,eng)=>en()?eng:fi;
const KEY='astral.basement.d15a.v1';
const D=Object.freeze({width:10,depth:8,wall:.25,wallBottom:-2.95,wallTop:.10,
 footingWidth:.80,footingBottom:-3.35,footingTop:-2.95,
 slabBottom:-2.95,slabTop:-2.79,baseGrade:0,
 rebarDiameter:.012,illustrativeSpacing:.25,illustrativeCover:.05});
const stages=[
 ['ready','Koko rakenne','Complete structure'],
 ['excavate','Kaivanto ja pohjatyöt','Excavation and groundworks'],
 ['footform','Anturoiden muotit','Footing formwork'],
 ['footsteel','Anturoiden raudoitus','Footing reinforcement'],
 ['footpour','Anturoiden valu','Footing concrete pour'],
 ['wallsteel','Kellariseinän raudoitus','Basement wall reinforcement'],
 ['wallform','Kellariseinän muotit','Wall formwork'],
 ['wallpour','Kellariseinän valu','Wall concrete pour'],
 ['slab','Kellarin lattia ja radonvaraus','Basement slab and radon provision'],
 ['moisture','Vedeneristys ja salaojat','Waterproofing and drainage']
];
let active=false,stage='ready',cutaway=true,percent=65,owner=null,refresh=()=>{},cached=null,cacheKey='';
const colors={
 concrete:[.70,.73,.75],foot:[.68,.70,.72],wet:[.50,.56,.59],wood:[.66,.43,.23],
 steel:[.74,.26,.12],ground:[.50,.40,.29],gravel:[.53,.53,.48],water:[.16,.52,.70],
 insulation:[.19,.59,.53],membrane:[.10,.23,.38],soil:[.50,.42,.28],
 radon:[.76,.59,.16],outline:[.93,.74,.33],tie:[.35,.33,.29]};
function cube(cx,cy,cz,w,h,l,color,kind,alpha=1){
 if(![cx,cy,cz,w,h,l].every(Number.isFinite)||w<=0||h<=0||l<=0)return[];
 const x=w/2,y=h/2,z=l/2;
 const p=[[cx-x,cy-y,cz-z],[cx+x,cy-y,cz-z],[cx+x,cy+y,cz-z],[cx-x,cy+y,cz-z],
 [cx-x,cy-y,cz+z],[cx+x,cy-y,cz+z],[cx+x,cy+y,cz+z],[cx-x,cy+y,cz+z]];
 const quads=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
 const out=[];
 for(const q of quads)for(const t of [[0,1,2],[0,2,3]])out.push({v:t.map(i=>p[q[i]]),c:color,a:alpha,kind});
 return out;
}
function tube(a,b,r,color,kind,sides=6){
 if(![...a,...b,r].every(Number.isFinite)||r<=0)return[];
 const delta=a.map((v,i)=>b[i]-v),len=Math.hypot(...delta);
 if(len<.0001)return[];
 const axis=delta.map(v=>v/len),seed=Math.abs(axis[1])<.8?[0,1,0]:[1,0,0],
 cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const norm=v=>v.map(x=>x/Math.hypot(...v));
 const U=norm(cross(axis,seed)),V=cross(axis,U),out=[];
 const pt=(at,theta)=>at.map((v,i)=>v+r*(Math.cos(theta)*U[i]+Math.sin(theta)*V[i]));
 for(let k=0;k<sides;k++){
  const t=k*2*Math.PI/sides,t1=(k+1)*2*Math.PI/sides;
  const A=pt(a,t),B=pt(a,t1),C=pt(b,t),E=pt(b,t1);
  out.push({v:[A,C,E],c:color,kind},{v:[A,E,B],c:color,kind});
 }
 return out;
}
function ring(y,h,t,color,kind,skipFront=false){
 const out=[],{width:L,depth:W}=D;
 const sides=[
 [0,L,W/2-t/2,L,t],[0,L,-W/2+t/2,L,t],
 [1,W,L/2-t/2,t,W-2*t],[1,W,-L/2+t/2,t,W-2*t]];
 for(let index=0;index<sides.length;index++){
  if(skipFront&&index===0)continue;
  if(index===0||index===1){const z=sides[index][2];out.push(...cube(0,y,z,L,h,t,color,kind));}
  else{const x=sides[index][2];out.push(...cube(x,y,0,t,h,W-2*t,color,kind));}
 }
 return out;
}
function rebarWall(){
 const ret=[],r=D.rebarDiameter/2,c=D.illustrativeCover,sp=D.illustrativeSpacing,
 bottom=D.wallBottom+c,top=D.wallTop-c,L=D.width,W=D.depth,t=D.wall;
 const segments=[
 {axis:0,level:W/2-c,from:-L/2+c,to:L/2-c},
 {axis:0,level:W/2-t+c,from:-L/2+c,to:L/2-c},
 {axis:0,level:-W/2+c,from:-L/2+c,to:L/2-c},
 {axis:0,level:-W/2+t-c,from:-L/2+c,to:L/2-c},
 {axis:2,level:L/2-c,from:-W/2+t+c,to:W/2-t-c},
 {axis:2,level:L/2-t+c,from:-W/2+t+c,to:W/2-t-c},
 {axis:2,level:-L/2+c,from:-W/2+t+c,to:W/2-t-c},
 {axis:2,level:-L/2+t-c,from:-W/2+t+c,to:W/2-t-c}
 ];
 for(const s of segments){
  for(let n=0;n<=Math.floor((s.to-s.from)/sp);n++){
   const q=s.from+n*sp;
   if(q>s.to+.00001)break;
   const a=s.axis===0?[q,bottom,s.level]:[s.level,bottom,q];
   const b=s.axis===0?[q,top,s.level]:[s.level,top,q];
   ret.push(...tube(a,b,r,colors.steel,'wall-vertical'));
  }
  for(let n=0;n<=Math.floor((top-bottom)/sp);n++){
   const y=bottom+n*sp;
   const a=s.axis===0?[s.from,y,s.level]:[s.level,y,s.from];
   const b=s.axis===0?[s.to,y,s.level]:[s.level,y,s.to];
   ret.push(...tube(a,b,r,colors.steel,'wall-horizontal'));
  }
 }
 return ret;
}
function rebarFooting(){
 const ret=[],r=D.rebarDiameter/2,y1=D.footingBottom+.065,y2=D.footingTop-.065,L=D.width,W=D.depth,t=D.footingWidth;
 for(const y of [y1,y2])for(const offset of [-.22,.22]){
  const z=(W/2-t/2)+offset;
  for(const zSign of [-1,1])ret.push(...tube([-L/2+.07,y,zSign*z],[L/2-.07,y,zSign*z],r,colors.steel,'foot-longitudinal'));
  const x=(L/2-t/2)+offset;
  for(const xSign of [-1,1])ret.push(...tube([xSign*x,y,-W/2+t+.07],[xSign*x,y,W/2-t-.07],r,colors.steel,'foot-longitudinal'));
 }
 // Sparse cross-ties for visibility only. Exact quantity, bends and anchorage unspecified.
 for(const x of [-4,-2,0,2,4])for(const zSign of [-1,1]){
  const z=zSign*(W/2-t/2);
  ret.push(...tube([x,y1,z-.22],[x,y1,z+.22],r,colors.steel,'foot-cross-tie'));
 }
 return ret;
}
function formFooting(){
 const ret=[],t=D.footingWidth,L=D.width,W=D.depth,y=(D.footingBottom+D.footingTop)/2;
 for(const sign of [-1,1]){
  ret.push(...cube(0,y,sign*(W/2+.033),L,.45,.045,colors.wood,'foot-form'));
  ret.push(...cube(sign*(L/2+.033),y,0,.045,.45,W,colors.wood,'foot-form'));
  ret.push(...cube(0,y,sign*(W/2-t-.027),L,.45,.045,colors.wood,'foot-form'));
  ret.push(...cube(sign*(L/2-t-.027),y,0,.045,.45,W-2*t,colors.wood,'foot-form'));
 }
 return ret;
}
function formWalls(){
 const ret=[],L=D.width,W=D.depth,t=D.wall,h=D.wallTop-D.wallBottom;
 const y=(D.wallTop+D.wallBottom)/2,thickness=.04;
 for(const sign of [-1,1]){
  // Near-side board omitted by design in cutaway: it is NOT a missing load-bearing wall.
  if(!(cutaway&&sign===1))ret.push(...cube(0,y,sign*(W/2+.04),L,h,thickness,colors.wood,'wall-form'));
  ret.push(...cube(0,y,sign*(W/2-t-.04),L,h,thickness,colors.wood,'wall-form'));
  ret.push(...cube(sign*(L/2+.04),y,0,thickness,h,W,colors.wood,'wall-form'));
  ret.push(...cube(sign*(L/2-t-.04),y,0,thickness,h,W-2*t,colors.wood,'wall-form'));
 }
 // Representative external vertical walers, never a formwork stability calculation.
 for(let x=-4.5;x<=4.5;x+=1.5){
  ret.push(...cube(x,y,-W/2-.10,.07,h+.10,.09,colors.tie,'waler'));
  if(!cutaway)ret.push(...cube(x,y,W/2+.10,.07,h+.10,.09,colors.tie,'waler'));
 }
 for(const yy of [D.wallBottom+.6,D.wallBottom+1.6,D.wallBottom+2.6]){
  for(let xx=-4;xx<=4;xx+=2){
   ret.push(...tube([xx,yy,W/2-t-.12],[xx,yy,W/2+.12],.013,colors.tie,'form-tie'));
  }
 }
 return ret;
}
function moistureLayers(){
 const ret=[],L=D.width,W=D.depth,h=D.wallTop-D.wallBottom,y=(D.wallTop+D.wallBottom)/2;
 // Exterior schematic membrane and thermal protection. Layer composition and fixing TBD.
 ret.push(...ring(y,h,.014,colors.membrane,'waterproof-membrane',cutaway));
 const off=.11;
 for(const s of [-1,1]){
  if(!(cutaway&&s===1))ret.push(...cube(0,y,s*(W/2+off),L,h,.10,colors.insulation,'exterior-insulation'));
  ret.push(...cube(s*(L/2+off),y,0,.10,h,W,colors.insulation,'exterior-insulation'));
 }
 // Perimeter drainage routing only, not confirmed gradient/pipe invert.
 const yPipe=D.footingBottom+.10,R=.07,clear=.46;
 for(const s of [-1,1]){
  ret.push(...tube([-L/2-clear,yPipe,s*(W/2+clear)],[L/2+clear,yPipe,s*(W/2+clear)],R,colors.water,'foundation-drain',8));
  ret.push(...tube([s*(L/2+clear),yPipe,-W/2-clear],[s*(L/2+clear),yPipe,W/2+clear],R,colors.water,'foundation-drain',8));
 }
 return ret;
}
function gravel(){
 return [
 ...cube(0,-3.14,0,D.width-2*D.wall,.34,D.depth-2*D.wall,colors.gravel,'capillary-break'),
 ...tube([-3.75,-3.06,0],[3.75,-3.06,0],.035,colors.radon,'radon-reserve',6)
 ];
}
function footConcrete(){return ring((D.footingBottom+D.footingTop)/2,D.footingTop-D.footingBottom,D.footingWidth,colors.foot,'concrete-footing');}
function wallConcrete(fraction=1){
 const h=(D.wallTop-D.wallBottom)*Math.max(0,Math.min(1,fraction));
 if(h<=.001)return[];
 return ring(D.wallBottom+h/2,h,D.wall,colors.concrete,'concrete-basement-wall',cutaway);
}
function floorSlab(){
 return cube(0,(D.slabTop+D.slabBottom)/2,0,D.width-2*D.wall,D.slabTop-D.slabBottom,D.depth-2*D.wall,colors.concrete,'concrete-floor');
}
function excavation(){
 const L=D.width+2.2,W=D.depth+2.2,depth=3.45,groundY=-3.55;
 const ret=[...cube(0,groundY,0,L,.10,W,colors.gravel,'excavation-bottom')];
 // Schematic vertical soil edges, NOT a geotechnical excavation slope or support design.
 for(const s of [-1,1]){
  ret.push(...cube(0,-1.73,s*(W/2+.12),L,3.55,.24,colors.soil,'soil-schematic'));
  ret.push(...cube(s*(L/2+.12),-1.73,0,.24,3.55,W,colors.soil,'soil-schematic'));
 }
 return ret;
}
const volumes=()=>{
 const L=D.width,W=D.depth,t=D.wall,b=D.footingWidth;
 const ringArea=t=>(L*W-(L-2*t)*(W-2*t));
 const foot=ringArea(b)*(D.footingTop-D.footingBottom);
 const wall=ringArea(t)*(D.wallTop-D.wallBottom);
 const floor=(L-2*t)*(W-2*t)*(D.slabTop-D.slabBottom);
 return{footingM3:foot,wallM3:wall,slabM3:floor,concreteM3:foot+wall+floor,footprintM2:L*W,
  interiorM2:(L-2*t)*(W-2*t),unit:'m',source:'geometric illustrative volumes; no waste, openings or additions'};
};
function polygons(){
 if(!active)return[];
 const key=[stage,cutaway,percent].join(':');
 if(cacheKey===key&&cached)return cached;
 let out=[];
 if(stage==='excavate'){out=excavation();}
 else if(stage==='footform'){out=[...formFooting(),...gravel()];}
 else if(stage==='footsteel'){out=[...rebarFooting(),...formFooting(),...gravel()];}
 else if(stage==='footpour'){out=[...footConcrete(),...gravel()];}
 else if(stage==='wallsteel'){out=[...footConcrete(),...rebarWall(),...rebarFooting()];}
 else if(stage==='wallform'){out=[...footConcrete(),...rebarWall(),...formWalls()];}
 else if(stage==='wallpour'){out=[...footConcrete(),...rebarWall(),...wallConcrete(percent/100),...formWalls()];}
 else if(stage==='slab'){out=[...footConcrete(),...wallConcrete(),...gravel(),...floorSlab()];}
 else if(stage==='moisture'){out=[...footConcrete(),...wallConcrete(),...gravel(),...floorSlab(),...moistureLayers()];}
 else out=[...footConcrete(),...wallConcrete(),...gravel(),...floorSlab(),...moistureLayers()];
 if(out.length>16000)throw Error('D15a geometry density exceeded phone limit: '+out.length);
 cacheKey=key;cached=out;return out;
}
function update(){cacheKey='';cached=null;refresh();}
function bind(opts){
 if(!opts||typeof opts.refresh!=='function'||typeof opts.activate!=='function'||typeof opts.deactivate!=='function')return false;
 owner=opts;refresh=opts.refresh;return true;
}
async function open(){
 if(!owner)return false;
 if(!await owner.activate())return false;
 active=true;document.body.dataset.astralBasement='true';update();render();return true;
}
function close(){
 if(!active)return true;
 active=false;delete document.body.dataset.astralBasement;update();owner?.deactivate?.();render();return true;
}
function setStage(s){
 if(!stages.some(v=>v[0]===s))return false;
 stage=s;update();render();return true;
}
function setCut(v){cutaway=!!v;update();render();return true;}
function setPour(v){const p=Number(v);if(!Number.isFinite(p)||p<0||p>100)return false;percent=p;update();render();return true;}
function exportData(){
 return{schema:'astral.basement.study.v1',status:'education-not-structural-design',units:'m',
  model:{...D},stage,cutaway,percent,geometricQuantities:volumes(),
  missing:['pohjatutkimus','pohjaveden korkeus','maa- ja rakennuskuormat','pohjarakennesuunnitelma',
  'anturan rakenne- ja geotekninen mitoitus','tankokoot ja jatkokset','betonipeite ja rasitusluokat',
  'muotti- ja tukisuunnitelma','valujako ja työsaumat','kellarin vedenpaine','routamitoitus',
  'vedeneristysjärjestelmä','radon- ja salaojasuunnitelma','kaivannon tuenta ja turvallisuus'],
  notes:['1 XYZ = 1 m in this isolated model, existing circus terrain remains separate.',
   'Diameter and spacing are illustrative, not approved reinforcement.',
   'Visual formwork does not constitute a form pressure/bracing calculation.',
   'Pour percentage is display progress, not approved lift thickness or pour rate.',
   'Concrete volumes exclude openings, waste, joints, cover and construction tolerances.']};
}
const panel=document.createElement('section');panel.id='astral-basement-panel-d15a';panel.hidden=true;
panel.style.cssText='position:absolute;top:7px;right:9px;z-index:95;width:min(330px,calc(100% - 20px));box-sizing:border-box;background:rgba(9,33,48,.96);border:1px solid #d7c398;border-radius:11px;color:#fff1d6;padding:9px;font:12px system-ui;max-height:65%;overflow:auto';
const heading=document.createElement('strong');heading.textContent=tr('🏠 Kellariperustukset 1:1','🏠 Basement foundations 1:1');
const controls=document.createElement('div');controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:7px 0';
const layer=document.createElement('select');layer.id='astral-basement-phase-d15a';
layer.style.cssText='width:100%;min-height:42px;border-radius:6px;background:#204052;color:#fff4df;padding:6px';
for(const [id,fi,english] of stages){
 const option=document.createElement('option');option.value=id;option.textContent=tr(fi,english);layer.append(option);
}
layer.onchange=()=>setStage(layer.value);
const cut=document.createElement('label');cut.style.cssText='display:flex;align-items:center;gap:6px';
const cutCheck=document.createElement('input');cutCheck.type='checkbox';cutCheck.checked=cutaway;
cutCheck.onchange=()=>setCut(cutCheck.checked);cut.append(cutCheck,document.createTextNode(tr('Etuseinän leikkaus','Front wall cutaway')));
const pour=document.createElement('label');pour.style.cssText='display:block;margin:7px 0';pour.id='astral-basement-pour-d15a';
const pourSlider=document.createElement('input');pourSlider.type='range';pourSlider.min='0';pourSlider.max='100';pourSlider.step='5';pourSlider.value=String(percent);
pourSlider.style.cssText='width:100%';pourSlider.oninput=()=>setPour(pourSlider.value);
pour.append(document.createTextNode(tr('Valun havainne-etenemä (ei valunopeus)','Illustrative concrete fill (not pour rate)')),pourSlider);
const stats=document.createElement('p');stats.id='astral-basement-stats-d15a';stats.style.cssText='font-size:12px;line-height:1.45;margin:8px 0';
const warn=document.createElement('p');warn.style.cssText='font-size:11px;color:#ffdcab;line-height:1.45';
warn.textContent=tr('Opetusmalli. Mitat, raudoitus, muotit ja valujako ovat alustavia: rakenne- ja pohjarakennesuunnittelijan mitoitus puuttuu. Kaivannon pystysuorat reunat eivät ole työmaan tuentasuunnitelma.',
 'Study model only: dimensions, reinforcement, forms and pour stages are not engineered. Vertical excavation faces do not represent safe temporary shoring.');
const notes=document.createElement('details');notes.id='astral-basement-technical-d15a';
const noteTitle=document.createElement('summary');
noteTitle.textContent=tr('Suunnittelun tarkistuslista ja lähteet','Engineering checklist and sources');notes.append(noteTitle);
notes.style.cssText='margin:8px 0;padding:5px;border-top:1px solid #7795a4;line-height:1.45';
const check=[
 ['Pohjatutkimus ja kaivanto: kantavuus, painumat, pohjavesi, routivuus ja kaivannon tuentatarve.',
  'Soil investigation and excavation: bearing, settlement, groundwater, frost and shoring.'],
 ['Raudoitus: rakennesuunnittelija määrittää materiaalin, tankokoot, jaot, jatkokset, ankkuroinnin sekä betonipeitteen. Mallin 12 mm / 250 mm / 50 mm ovat vain geometriaesimerkkejä.',
  'Reinforcement: engineer specifies grade, diameters, spacing, laps, anchors and cover. Model 12 mm / 250 mm / 50 mm are visual examples only.'],
 ['Laudoitus: tarkista valupaine, tuennat, tiiviys, seinämuottien siteet, varaukset ja työskentelytaso.',
  'Formwork: design fresh-concrete pressure, bracing, watertight ties, penetrations and safe work platforms.'],
 ['Valu: suunnitelman mukainen valmisbetoni ja valujako, nostonopeus, tiivistäminen, työsaumat, lujuuden seuranta sekä jälkihoito. Liukusäädin ei kuvaa oikeaa valunopeutta.',
  'Pour: design-specified concrete and sequence, lift rate, compaction, joints, strength and curing. Slider is not a real pour rate.'],
 ['Kellari: ulkopuolinen vedeneristys/vedenpaine-eristys, salaojitus, lämmön- ja routasuojaus, kapillaarikatko sekä radonliitosten tiivistäminen.',
  'Basement: waterproofing/water-pressure design, drainage, insulation/frost, capillary break and radon sealing.']
];
for(const [fi,english] of check){
 const p=document.createElement('p');p.textContent=tr(fi,english);p.style.cssText='margin:5px 0';notes.append(p);
}
const refs=[
 ['Pohjarakenteet 465/2014','https://www.finlex.fi/fi/lainsaadanto/2014/465'],
 ['Kosteustekninen toimivuus 782/2017','https://www.finlex.fi/fi/lainsaadanto/2017/782'],
 ['Betonipeite · Betonitieto','https://www.betonitieto.fi/tyomaat/betonitoiden-johtaminen-talonrakentaminen/betonityot/raudoitustyot/betonipeite.html'],
 ['Muottien laatu · Betonitieto','https://www.betonitieto.fi/tyomaat/betonitoiden-johtaminen-talonrakentaminen/betonitoiden-suunnittelu/muottitoiden-suunnittelu/muottityon-laatuvaatimukset.html'],
 ['Rakenteiden valu · Betonitieto','https://www.betonitieto.fi/tyomaat/betonitoiden-tekijat/betonointi/rakenteiden-valu.html']
];
for(const [name,href] of refs){
 const link=document.createElement('a');link.href=href;link.target='_blank';link.rel='noopener noreferrer';
 link.textContent=name;link.style.cssText='display:block;color:#9fe0ff;margin:4px 0';notes.append(link);
}
function button(text,cb){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=cb;
 b.style.cssText='min-height:38px;background:#244657;color:#fff3e0;border:1px solid #abc0b7;border-radius:7px;padding:6px 9px;font:600 12px system-ui';
 controls.append(b);return b;
}
button(tr('Vie mallin JSON','Export model JSON'),()=>{
 const blob=new Blob([JSON.stringify(exportData(),null,2)],{type:'application/json'});
 const href=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=href;a.download='astral-kellariperustus-havainnemalli.json';a.click();URL.revokeObjectURL(href);
});
button(tr('Sulje ja palauta Astral','Close / return to Astral'),close);
panel.append(heading,layer,cut,pour,stats,warn,notes,controls);
function render(){
 if(!panel.isConnected||!active){panel.hidden=true;return;}
 panel.hidden=false;layer.value=stage;cutCheck.checked=cutaway;
 pour.style.display=stage==='wallpour'?'block':'none';pourSlider.value=String(percent);
 const q=volumes(),f=v=>v.toFixed(2).replace('.',en()?'.':',');
 stats.textContent=tr(
  '10,00 × 8,00 m • ulkomitat · Anturat '+f(q.footingM3)+' m³ · Kellarin seinät '+f(q.wallM3)+' m³ · Lattia '+f(q.slabM3)+' m³ · Yhteensä '+f(q.concreteM3)+' m³ (vain geometria)',
  '10.00 × 8.00 m external • Footings '+f(q.footingM3)+' m³ • Walls '+f(q.wallM3)+' m³ • Slab '+f(q.slabM3)+' m³ • Total '+f(q.concreteM3)+' m³ (geometry only)'
 );
}
for(const type of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])
 panel.addEventListener(type,e=>e.stopPropagation());
const style=document.createElement('style');
style.textContent='body[data-astral-basement="true"] #astral-rabbit-eye-finder-d14f,body[data-astral-basement="true"] #astral-light-quick-d14i,body[data-astral-basement="true"] #astral-shortcuts-toggle-d14m,body[data-astral-basement="true"] #astral-shortcuts-panel-d14m{display:none!important}';
document.head.append(style);
const root=document.getElementById('board-wrap');if(root)root.append(panel);
window.AstralBasementD15A=Object.freeze({version:'D15a',open,close,active:()=>active,
 polygons,volumes,exportData,setStage,setCut,setPour,bind,stages:()=>stages.map(x=>x[0]),
 status:()=>({active,stage,cutaway,percent,triangles:polygons().length,dimensions:{...D}}),
 geometry:{cube,tube,ring}});
window.AstralBasementNativeD15A?.bind?.();
})();
