/* ASTRAL D15c · Taikurin rantarinteen talo. Native XYZ construction.
 * Architectural picture supplied by user: stone basement, Gothic timber residence,
 * high conical tower, two gables, balcony/pergola, cliff and sea-facing terrace.
 * This is a real 3D scene object in existing Astral WebGL, not an image/texture/overlay.
 * Local units in the animated city are scenic; D15b separately retains 1XYZ=1m.
 */
(()=>{'use strict';
if(window.AstralWizardResidenceD15C)return;
const KEY='astral.wizard.house.d15c.v1',TAU=2*Math.PI;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),finite=Number.isFinite;
const palette={
 stone:[.46,.48,.48],stone2:[.57,.54,.50],stoneDark:[.30,.32,.33],
 grout:[.32,.33,.34],beam:[.16,.19,.21],timber:[.27,.29,.29],plaster:[.62,.60,.54],
 roof:[.14,.20,.26],roof2:[.21,.27,.33],ridge:[.30,.33,.34],
 glass:[.92,.65,.33],glassDay:[.51,.48,.37],frame:[.13,.15,.17],
 railing:[.26,.23,.22],deck:[.47,.37,.28],rock:[.48,.46,.43],rockLight:[.60,.59,.56],
 plants:[.24,.37,.25],ember:[1,.43,.18],light:[.99,.72,.34],
 drain:[.22,.47,.58],drainDark:[.12,.25,.32],rain:[.39,.58,.68],inspection:[.47,.52,.52]
};
let opts={enabled:true,followHouse:true,x:0,z:0,yaw:0,scale:1,
  drainFall:50,visible:{foundation:true,main:true,roof:true,tower:true,terrace:true,rocks:true,details:true,services:true}};
try{
 const s=JSON.parse(localStorage.getItem(KEY)||'null');
 if(s&&s.schema==='astral.wizard.house.d15c.v1'){
  opts={...opts,enabled:s.enabled!==false,followHouse:s.followHouse!==false,
   x:finite(s.x)?clamp(s.x,-4,4):0,z:finite(s.z)?clamp(s.z,-4,4):0,
   yaw:finite(s.yaw)?clamp(s.yaw,-Math.PI,Math.PI):0,
   scale:finite(s.scale)?clamp(s.scale,.6,1.3):1,
   drainFall:finite(s.drainFall)?clamp(s.drainFall,0,100):50,
   visible:{...opts.visible,...(s.visible||{})}};
 }
}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({schema:'astral.wizard.house.d15c.v1',...opts}));return true}catch(_){return false}};
const groups=[
 ['foundation','Kivikellari ja kaaret','Stone cellar and arches'],
 ['main','Puurunko ja pääjulkisivut','Timber body and elevations'],
 ['roof','Jyrkät liuskekivikatot','Steep slate roofs'],
 ['tower','Torni ja kartiokatto','Tower and conical roof'],
 ['terrace','Terassit ja pergola','Terraces and pergola'],
 ['rocks','Kallioinen rinne','Rocky slope'],
 ['details','Ikkunat, valot ja koristeet','Windows, light and trim'],
 ['services','Viemärit ja salaojat','Drainage and sewer lines']
];
function pos(x,y,z){return[x,y,z]}
const base={};let group='main';
function emit(a,b,c,col,kind,unlit=false){
 if(![...a,...b,...c].every(finite))return;
 (base[group]||(base[group]=[])).push({v:[a,b,c],c:col,kind:'wizard:'+kind,part:group,unlit});
}
function quad(a,b,c,d,col,kind,unlit=false){
 emit(a,b,c,col,kind,unlit);emit(a,c,d,col,kind,unlit);
}
function box(x,y,z,w,h,d,col,kind){
 const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
 quad(pos(x0,y0,z1),pos(x1,y0,z1),pos(x1,y1,z1),pos(x0,y1,z1),col,kind);
 quad(pos(x1,y0,z0),pos(x0,y0,z0),pos(x0,y1,z0),pos(x1,y1,z0),col,kind);
 quad(pos(x0,y0,z0),pos(x0,y0,z1),pos(x0,y1,z1),pos(x0,y1,z0),col,kind);
 quad(pos(x1,y0,z1),pos(x1,y0,z0),pos(x1,y1,z0),pos(x1,y1,z1),col,kind);
 quad(pos(x0,y1,z1),pos(x1,y1,z1),pos(x1,y1,z0),pos(x0,y1,z0),col,kind);
 quad(pos(x0,y0,z0),pos(x1,y0,z0),pos(x1,y0,z1),pos(x0,y0,z1),col,kind);
}
function bar(a,b,r,col,kind,sides=5){
 const d=b.map((x,i)=>x-a[i]),len=Math.hypot(...d);if(len<.000001)return;
 const axis=d.map(x=>x/len),ref=Math.abs(axis[1])>.87?[1,0,0]:[0,1,0];
 const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const raw=cr(axis,ref),mag=Math.hypot(...raw)||1,u=raw.map(x=>x/mag),v=cr(axis,u);
 const point=(p,t)=>p.map((x,i)=>x+r*(u[i]*Math.cos(t)+v[i]*Math.sin(t)));
 for(let i=0;i<sides;i++){
  const t=TAU*i/sides,t2=TAU*(i+1)/sides,A=point(a,t),B=point(a,t2),C=point(b,t),D=point(b,t2);
  quad(A,B,D,C,col,kind);
 }
}
function cylinder(x,y,z,r0,r1,h,col,kind,N=12){
 const low=[],high=[];for(let i=0;i<N;i++){
  const a=TAU*i/N;low.push(pos(x+Math.cos(a)*r0,y,z+Math.sin(a)*r0));
  high.push(pos(x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1));
 }
 for(let i=0;i<N;i++)quad(low[i],low[(i+1)%N],high[(i+1)%N],high[i],col,kind);
}
function gabledRoof(x,z,w,d,eave,rise,orientation='z'){
 // Physically sloped triangular roof planes, ridge line and shingle courses.
 const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
 if(orientation==='z'){
  quad(pos(x0,eave,z0),pos(x,eave+rise,z0),pos(x,eave+rise,z1),pos(x0,eave,z1),palette.roof,'roof-slope');
  quad(pos(x,eave+rise,z0),pos(x1,eave,z0),pos(x1,eave,z1),pos(x,eave+rise,z1),palette.roof2,'roof-slope');
  bar(pos(x,eave+rise+.006,z0),pos(x,eave+rise+.006,z1),.017,palette.ridge,'roof-ridge',5);
  for(let side of [-1,1])for(let n=1;n<=6;n++){
   const t=n/7,xx=x+side*w*.5*t,yy=eave+rise*(1-t)+.004;
   bar(pos(xx,yy,z0),pos(xx,yy,z1),.0046,n%2?palette.roof2:palette.ridge,'roof-shingle',3);
  }
 }else{
  quad(pos(x0,eave,z0),pos(x0,eave+rise,z),pos(x1,eave+rise,z),pos(x1,eave,z0),palette.roof,'roof-slope');
  quad(pos(x0,eave+rise,z),pos(x0,eave,z1),pos(x1,eave,z1),pos(x1,eave+rise,z),palette.roof2,'roof-slope');
  bar(pos(x0,eave+rise+.005,z),pos(x1,eave+rise+.005,z),.017,palette.ridge,'roof-ridge');
  for(let side of [-1,1])for(let n=1;n<=6;n++){
   const t=n/7,zz=z+side*d*.5*t,yy=eave+rise*(1-t)+.005;
   bar(pos(x0,yy,zz),pos(x1,yy,zz),.0046,n%2?palette.roof2:palette.ridge,'roof-shingle',3);
  }
 }
}
function windowFrame(x,y,z,w,h,kind='upper',orientation='front'){
 const dark=palette.frame,glass=palette.glass;
 const zz=z+.010;
 // Real recessed window: supporting frame bars occupy XYZ thickness and glass is recessed.
 if(orientation==='front'){
  box(x,y,z-.018,w+.041,h+.045,.02,dark,'window-reveal');
  quad(pos(x-w/2,y-h/2,zz),pos(x+w/2,y-h/2,zz),pos(x+w/2,y+h/2,zz),pos(x-w/2,y+h/2,zz),glass,'window-glass',true);
  bar(pos(x,y-h/2,zz+.014),pos(x,y+h/2,zz+.014),.006,dark,'window-mullion',4);
  bar(pos(x-w/2,y,zz+.014),pos(x+w/2,y,zz+.014),.006,dark,'window-mullion',4);
 }else{
  box(z-.018,y,x,.021,h+.04,w+.04,dark,'window-reveal');
  quad(pos(z+.01,y-h/2,x-w/2),pos(z+.01,y-h/2,x+w/2),pos(z+.01,y+h/2,x+w/2),pos(z+.01,y+h/2,x-w/2),glass,'window-glass',true);
 }
 if(kind==='gothic'){
  bar(pos(x-w/2,y+h/2,zz+.015),pos(x,y+h/2+.095,zz+.015),.014,palette.stone2,'pointed-arch');
  bar(pos(x,y+h/2+.095,zz+.015),pos(x+w/2,y+h/2,zz+.015),.014,palette.stone2,'pointed-arch');
 }
}
function frontWallWithOpenings(y0,y1,z,width,windows,col,tag){
 const x0=-.48,x1=width-.48;
 const bottom=Math.min(...windows.map(w=>w.bottom)),top=Math.max(...windows.map(w=>w.top));
 box((x0+x1)/2,(y0+bottom)/2,z,x1-x0,bottom-y0,.04,col,tag+'-wall');
 box((x0+x1)/2,(y1+top)/2,z,x1-x0,y1-top,.04,col,tag+'-wall');
 const sorted=[...windows].sort((a,b)=>a.x-b.x);let from=x0;
 for(const w of sorted){
  const start=w.x-w.width/2;
  if(start>from+.0002)box((start+from)/2,(bottom+top)/2,z,start-from,top-bottom,.04,col,tag+'-jamb');
  from=w.x+w.width/2;
 }
 if(from<x1-.0002)box((from+x1)/2,(bottom+top)/2,z,x1-from,top-bottom,.04,col,tag+'-jamb');
 group='details';
 for(const w of windows)windowFrame(w.x,(w.bottom+w.top)/2,z,w.width,w.top-w.bottom,tag==='stone'?'arch':'gothic');
 group=tag==='stone'?'foundation':'main';
}
function build(){
 for(const p of groups)base[p[0]]=[];
 group='foundation';
 // Sea-facing stone substructure, slightly exposed above outcropping.
 box(.12,-.37,-.51,1.35,.58,.04,palette.stone,'cellar-rear-wall');
 for(const x of [-.535,.775])box(x,-.37,0,.04,.58,1.07,palette.stone,'cellar-side-wall');
 box(.12,-.63,0,1.35,.05,1.07,palette.stone2,'cellar-floor');
 for(const x of [-.53,-.28,-.03,.22,.47,.72]){
  // Stone foundation string course; masonry rows are modelled as narrow raised bars.
  box(x,-.56,.54,.20,.015,.014,palette.stone2,'stone-course');
 }
 const basements=[-.25,.10,.44].map(x=>({x,width:.20,bottom:-.48,top:-.19}));
 // Front basement wall segmented into real structural piers and window openings.
 frontWallWithOpenings(-.66,.04,.555,1.33,basements,palette.stone,'stone');
 for(const x of [-.25,.10,.44]){
  group='details';
  bar(pos(x-.10,-.20,.575),pos(x,-.115,.575),.013,palette.stone2,'arched-cellar-window');
  bar(pos(x,-.115,.575),pos(x+.10,-.20,.575),.013,palette.stone2,'arched-cellar-window');
  group='foundation';
 }
 // Masonry trim / arched entrance and buttresses across the seaward face.
 box(.12,-.06,.565,1.38,.042,.063,palette.stoneDark,'cellar-cornice');
 for(const x of [-.51,-.12,.27,.70])box(x,-.34,.555,.045,.59,.055,palette.stone2,'stone-pier');
 group='main';
 // Timber/plaster upper floors, main L-shaped volume and projecting gable.
 box(.12,.64,-.516,1.34,1.16,.035,palette.plaster,'rear-main-wall');
 for(const x of [-.532,.772])box(x,.64,-.015,.035,1.16,1.04,palette.plaster,'side-main-wall');
 box(.12,.073,-.015,1.34,.035,1.04,palette.beam,'upper-floor');
 box(.12,1.207,-.015,1.34,.035,1.04,palette.beam,'upper-ceiling');
 // Projecting upper gable is enclosed on three sides but front remains a windowed façade.
 box(.41,.75,-.075,.68,1.29,.035,palette.timber,'gabled-rear');
 for(const x of [.07,.75])box(x,.75,.25,.035,1.29,.67,palette.timber,'gabled-side');
 for(const y of [.08,.55,1.10]){
  box(.12,y,.526,1.35,.035,.062,palette.beam,'timber-horizontal');
 }
 for(const x of [-.51,-.18,.18,.52,.80]){
  box(x,.65,.53,.029,1.15,.059,palette.beam,'timber-vertical');
 }
 for(const x of [-.34,.03,.43]){
  bar(pos(x,.1,.558),pos(x+.12,.54,.558),.017,palette.beam,'timber-brace');
  bar(pos(x+.12,.54,.558),pos(x+.24,.1,.558),.017,palette.beam,'timber-brace');
 }
 // Recessed gothic openings. Main façade is segmented instead of attaching 2D decals.
 const upper=[-.27,.04,.41].map(x=>({x,width:.16,bottom:.26,top:.58}));
 frontWallWithOpenings(.08,.66,.558,1.35,upper,palette.plaster,'upper');
 const upper2=[-.25,.05,.44].map(x=>({x,width:.15,bottom:.77,top:1.02}));
 frontWallWithOpenings(.66,1.20,.56,1.35,upper2,palette.plaster,'upper');
 group='main';
 // Side elevation timberwork and corner posts.
 for(const x of [-.55,.80]){
  box(x,.66,0,.036,1.25,1.13,palette.beam,'corner-post');
  for(const z of [-.43,.05,.48])box(x,.68,z,.04,1.10,.018,palette.timber,'side-post');
 }
 // Rear hillside entry door at left shoulder; real opening on separate back façade.
 box(.08,.18,-.545,.46,.48,.037,palette.stoneDark,'rear-entry-door');
 bar(pos(-.12,.40,-.565),pos(.08,.49,-.565),.015,palette.stone2,'rear-door-arch');
 group='roof';
 gabledRoof(.12,-.005,1.52,1.23,1.15,.52);
 gabledRoof(.40,.28,.79,.80,1.34,.56);
 // Faceted front gables match the user image steep roofs.
 const gable=[[.06,1.31,.64],[.40,1.90,.64],[.75,1.31,.64]];
 emit(...gable,palette.plaster,'front-gable');
 group='details';
 for(const xx of [.29,.41,.53]){
  windowFrame(xx,1.52,.653,.075,.14,'gothic');
 }
 group='tower';
 const tx=-.65,tz=.265;
 // Octagonal masonry tower, upper wood and conical spire, section rings and bay windows.
 cylinder(tx,-.50,tz,.245,.255,.66,palette.stone,'tower-stone',12);
 cylinder(tx,.16,tz,.246,.23,1.26,palette.timber,'tower-upper',12);
 for(const y of [.12,.56,1.00,1.36]){
  cylinder(tx,y,tz,.268,.268,.029,palette.stoneDark,'tower-belt',12);
 }
 for(let i=0;i<12;i+=3){
  const theta=TAU*i/12;
  const x=tx+Math.cos(theta)*.246,z=tz+Math.sin(theta)*.246;
  for(const y of [-.10,.42,.86,1.23]){
   const A=pos(x-.042,y-.074,z),B=pos(x+.042,y-.074,z),
    C=pos(x+.042,y+.074,z),D=pos(x-.042,y+.074,z);
   quad(A,B,C,D,palette.glass,'tower-lancet-window',true);
   bar(pos(x,y-.075,z+.012),pos(x,y+.074,z+.012),.007,palette.frame,'tower-mullion',4);
  }
 }
 cylinder(tx,1.42,tz,.285,.18,.15,palette.roof2,'tower-eave',14);
 cylinder(tx,1.57,tz,.32,.012,.79,palette.roof,'tower-spire',16);
 for(let i=0;i<16;i++)if(i%2===0){
  const a=TAU*i/16;
  bar(pos(tx+Math.cos(a)*.30,1.59,tz+Math.sin(a)*.30),
    pos(tx+Math.cos(a)*.012,2.34,tz+Math.sin(a)*.012),.003,palette.roof2,'spire-rib',3);
 }
 bar(pos(tx,2.33,tz),pos(tx,2.48,tz),.018,palette.ridge,'spire-finial');
 // Tall side dormer roof, chimney and wind vane.
 group='roof';
 box(.70,1.30,-.28,.11,.36,.11,palette.stone,'stone-chimney');
 box(.70,1.49,-.28,.15,.05,.15,palette.stoneDark,'chimney-cap');
 group='terrace';
 // Open seaward timber terrace, real posts, rail and roof beams at the right wing.
 box(1.16,.06,.31,1.03,.095,.96,palette.deck,'patio-deck');
 for(const x of [.74,1.25,1.65])for(const z of [-.12,.73]){
  bar(pos(x,-.59,z),pos(x,.86,z),.024,palette.railing,'terrace-post',6);
 }
 for(const z of [-.12,.73])bar(pos(.74,.85,z),pos(1.65,.85,z),.028,palette.beam,'pergola-crossbar');
 for(const x of [.74,.97,1.20,1.43,1.65]){
  bar(pos(x,.88,-.14),pos(x,.88,.76),.017,palette.beam,'pergola-slat');
 }
 // Open railings to preserve 3D views into the outdoor terrace.
 for(const z of [.74])for(let x=.77;x<=1.65;x+=.14){
  bar(pos(x,.11,z),pos(x,.45,z),.011,palette.railing,'balcony-baluster',4);
 }
 bar(pos(.73,.46,.74),pos(1.68,.46,.74),.014,palette.railing,'balcony-handrail');
 // Stone terrace lower retaining wall and stepped landing toward seafront.
 group='foundation';
 box(1.14,-.34,.80,1.16,.36,.12,palette.stone,'terrace-retaining-wall');
 for(let i=0;i<4;i++)box(1.58,-.40+i*.083,1.03+i*.12,.45,.08,.22,palette.stone2,'stone-steps');
 group='rocks';
 // Faceted granite outcrops rise behind the house, not a replacement terrain surface.
 let seed=230921;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<24;i++){
  const x=1.08+random()*.76,z=-.75+random()*.83;
  const height=.10+random()*.41,width=.12+random()*.35;
  const y=-.27+random()*.23;
  const A=pos(x-width/2,y,z-width/2),B=pos(x+width/2,y,z-width/2),
    C=pos(x+width/2,y,z+width/2),D=pos(x-width/2,y,z+width/2),
    top=pos(x+(.5-random())*.05,y+height,z+(.5-random())*.06),
    col=i%3===0?palette.rockLight:palette.rock;
  emit(A,B,top,col,'rock-face');emit(B,C,top,col,'rock-face');
  emit(C,D,top,col,'rock-face');emit(D,A,top,col,'rock-face');
 }
 group='details';
 // Wall sconces, balcony lights, small vegetation and terrace planters.
 for(const x of [-.25,.50,.74]){
  box(x,.67,.60,.043,.058,.025,palette.glass,'facade-lantern');
  bar(pos(x,.62,.62),pos(x,.73,.62),.007,palette.frame,'lantern-bracket',3);
 }
 for(let i=0;i<8;i++){
  const x=1.1+(i%4)*.28,z=1.05+Math.floor(i/4)*.16;
  bar(pos(x,-.1,z),pos(x,.02,z),.016,palette.plants,'shrub-stem',4);
  cylinder(x,-.055,z,.066,.03,.12,palette.plants,'coastal-shrub',6);
 }
 for(const k of groups)if(base[k[0]].length>2600)throw Error('D15c unexpectedly excessive native XYZ geometry '+k[0]);
}
function buildServices(){
 base.services=[];
 const prior=group;group='services';
 // Educational geometry only: local scenic XYZ units, not construction dimensions.
 const floorY=-.605,fall=.035+(opts.drainFall/100)*.055;
 const floorDrain=[.18,floorY,.18],sump=[.57,floorY-.035,.40],well=[.94,floorY-.035,.78];
 cylinder(floorDrain[0],floorDrain[1]-.035,floorDrain[2],.045,.045,.07,palette.drainDark,'floor-drain-body',10);
 cylinder(floorDrain[0],floorDrain[1]+.002,floorDrain[2],.052,.052,.012,palette.inspection,'floor-drain-grate',12);
 for(let i=0;i<4;i++)bar(pos(floorDrain[0]-.035+i*.023,floorY+.010,floorDrain[2]-.035),
  pos(floorDrain[0]-.035+i*.023,floorY+.010,floorDrain[2]+.035),.003,palette.drainDark,'drain-grate-slot',4);
 bar(floorDrain,pos(sump[0],sump[1],sump[2]),.018,palette.drain,'waste-pipe',7);
 cylinder(sump[0],sump[1]-.11,sump[2],.095,.095,.22,palette.inspection,'sump-chamber',12);
 cylinder(sump[0],sump[1]+.006,sump[2],.105,.105,.018,palette.drainDark,'sump-cover',12);
 bar(pos(sump[0],sump[1]+.01,sump[2]),pos(well[0],well[1]-.02,well[2]),.022,palette.drain,'collector-pipe',7);
 const corners=[[-.62,-.61,-.58],[.82,-.61,-.58],[.82,-.70,.83],[-.62,-.70,.83],[-.62,-.61,-.58]];
 for(let i=1;i<corners.length;i++)bar(pos(...corners[i-1]),pos(...corners[i]),.014,palette.drainDark,'perimeter-drain',6);
 cylinder(well[0],well[1]-.13,well[2],.10,.10,.26,palette.inspection,'inspection-well',12);
 cylinder(well[0],well[1]+.005,well[2],.112,.112,.02,palette.drainDark,'inspection-cover',12);
 const outletEnd=pos(1.62,well[1]-fall,.99);
 bar(pos(well[0],well[1]-.02,well[2]),outletEnd,.025,palette.drain,'sewer-outlet',8);
 bar(pos(.78,.22,.57),pos(.80,-.48,.61),.018,palette.rain,'rain-downpipe',6);
 bar(pos(.80,-.48,.61),pos(1.18,-.60,.79),.018,palette.rain,'rainwater-branch',6);
 group=prior;
}
build();
buildServices();
let timeline=0,cacheKey='',cache=[],cityPresent=false,controls=new Set();
function houses(){
 const h=window.AstralSceneObjects?.serialize?.()||[];
 return h.filter(x=>x?.model==='house'&&Array.isArray(x.position));
}
function sourceHouse(){
 const all=houses();
 if(!all.length)return null;
 // Reference: right-hand backstage house in the existing six-house city arrangement.
 // No unverified named "tower house" is invented.
 return all.some(x=>x.id==='house:5')?all.find(x=>x.id==='house:5'):
  all.slice().sort((a,b)=>b.position[0]-a.position[0])[0];
}
function anchor(){
 const house=sourceHouse();
 if(!house)return null;
 const src=window.AstralSceneObjects?.position?.(house)||house.position;
 const x=opts.followHouse?src[0]+1.11+opts.x:2.9+opts.x;
 const z=opts.followHouse?src[2]-.14+opts.z:-2.8+opts.z;
 const ground=window.AstralTerrainD14B?.sample?.(x,z);
 return {position:[x,finite(ground)?ground:-.53,z],source:house.id};
}
function inScene(){
 if(!opts.enabled)return false;
 const h=houses();if(h.length<3)return false;
 return cityPresent;
}
function transform(p,where){
 const [x,y,z]=p,a=opts.yaw,c=Math.cos(a),s=Math.sin(a),k=opts.scale;
 return[where[0]+k*(c*x-s*z),where[1]+k*y,where[2]+k*(s*x+c*z)];
}
function polys(){
 if(!inScene())return[];
 const an=anchor();if(!an)return[];
 const s=window.AstralDayNightD14I?.status?.(),moon=!!(s?.sunPower<.20);
 const dist=window.AstralWizardResidenceNativeD15C?.distance?.(an.position);
 const lod=finite(dist)&&dist>6.0?'distant':'full';
 const key=JSON.stringify({at:an.position,ang:opts.yaw,k:opts.scale,parts:opts.visible,moon,lod});
 if(key===cacheKey)return cache;
 const output=[],scaleBright=moon?1.0:.66;
 for(const [part,faces] of Object.entries(base)){
  if(!opts.visible[part])continue;
  for(const f of faces){
   // A far-away castle doesn't need every timber nail/shingle/rock face.
   // Preserve silhouette, roofs, tower and lit windows at every distance.
   if(lod==='distant'&&(
      f.kind==='wizard:roof-shingle'||f.kind==='wizard:spire-rib'||
      f.kind==='wizard:window-mullion'||f.kind==='wizard:timber-brace'||
      f.kind==='wizard:pergola-slat'||f.kind==='wizard:coastal-shrub'||
      f.kind==='wizard:rock-face'))continue;
   const color=f.unlit?f.c.map(v=>clamp(v*scaleBright,0,1)):f.c;
   output.push({v:f.v.map(p=>transform(p,an.position)),c:color,kind:f.kind,
    part,unlit:f.unlit});
  }
 }
 if(output.length>5500)throw Error('D15c exceeds mobile native faces cap');
 cacheKey=key;cache=output;return output;
}
function invalidate(){cacheKey='';cache=[];window.AstralAnimationBridge?.invalidate?.();for(const ui of controls)if(ui.isConnected)ui.update();}
function setPosition(value){
 if(!value||!['x','z','yaw','scale','followHouse','enabled'].includes(value.key))return false;
 const key=value.key,v=value.value;
 if(key==='followHouse'||key==='enabled'){opts[key]=!!v;}
 else if(!finite(Number(v)))return false;
 else if(key==='yaw')opts.yaw=clamp(Number(v),-Math.PI,Math.PI);
 else if(key==='scale')opts.scale=clamp(Number(v),.6,1.3);
 else opts[key]=clamp(Number(v),-4,4);
 save();invalidate();return true;
}
function setVisible(key,v){
 if(!Object.hasOwn(opts.visible,key))return false;
 opts.visible[key]=!!v;save();invalidate();return true;
}
function setDrainFall(value){
 const n=Number(value);if(!finite(n))return false;
 opts.drainFall=clamp(n,0,100);buildServices();save();invalidate();return true;
}
function onFrame(t,entries){
 if(!finite(t))return false;
 if(Array.isArray(entries))cityPresent=entries.some(e=>e?.cityRole==='dragon');
 if(Math.floor(t*3)===Math.floor(timeline*3))return true;
 timeline=Math.max(0,t);cacheKey='';return true;
}
function focus(point='all'){
 const where=anchor();if(!where)return false;
 const offset=point==='tower'?[-.64,1.15,.25]:point==='terrace'?[1.13,.14,.30]:[.12,.72,.12];
 return !!window.AstralWizardResidenceNativeD15C?.focus?.(transform(offset,where.position),opts.scale*(point==='all'?3.2:1.3));
}
function boundsPoints(){
 const at=anchor();if(!inScene()||!at)return[];
 const pts=[[-1,-.72,-.9],[1.9,-.72,1.4],[-.9,2.5,-.5],[1.8,1.3,-.8]];
 return pts.map(p=>transform(p,at.position));
}
function render(parent){
 const el=document.createElement('details');
 el.id='astral-wizard-residence-d15c';
 const summary=document.createElement('summary');summary.textContent=tr('🪄 Taikurin rantatalo · 3D-rakennus','🪄 Wizard seaside residence · 3D building');
 el.append(summary);
 const info=document.createElement('p');info.className='anim-note';
 info.textContent=tr('Kuvasta mallinnettu rakennus samassa XYZ-kaupungissa: kellari, puurakenteet, katot, torni, kallio ja terassi. Ei 1:1-LVI- tai rakennuslupamalli.',
 'Picture-based native XYZ house in same city: basement, timber, roofs, tower, rocks and terrace. Not 1:1 building permit or plumbing design.');
 el.append(info);
 const button=(fi,eng,callback)=>{
  const b=document.createElement('button');b.type='button';b.textContent=tr(fi,eng);
  b.style.cssText='min-height:38px;margin:3px;padding:6px;border:1px solid #b9a574;border-radius:7px;background:#284154;color:#ffe8c9;font:12px system-ui';
  b.onclick=callback;el.append(b);return b;
 };
 const visible=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';check.checked=opts.enabled;check.onchange=()=>setPosition({key:'enabled',value:check.checked});
 visible.append(check,document.createTextNode(tr('Näytä talo kaupungissa','Show residence in city')));
 visible.style.cssText='display:flex;gap:7px;align-items:center;min-height:40px';el.append(visible);
 button('Kohdista koko taloon','Focus whole house',()=>focus('all'));
 button('Kohdista torniin','Focus tower',()=>focus('tower'));
 button('Kohdista terassiin','Focus terrace',()=>focus('terrace'));
 const drainPanel=document.createElement('details'),drainTitle=document.createElement('summary');
 drainTitle.textContent=tr('Kellarin viemäröinnin säädöt','Basement drainage adjustments');
 drainPanel.append(drainTitle);
 const drainInfo=document.createElement('p');
 drainInfo.textContent=tr('Näyttää lattiakaivon, kokoojaputken, tarkastuskaivon, salaojarenkaan ja erillisen sadevesilinjan. Liukusäädin muuttaa vain 3D-havainteen kallistusta.',
 'Shows floor drain, collector, inspection chamber, perimeter drain and separate rainwater line. Slider changes only the visual 3D fall.');
 drainPanel.append(drainInfo);
 const drainLine=document.createElement('label');
 drainLine.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;min-height:36px';
 drainLine.append(document.createTextNode(tr('Putken kaato · havainne','Pipe fall · visual only')));
 const drainSlider=document.createElement('input');drainSlider.type='range';drainSlider.min='0';drainSlider.max='100';drainSlider.step='5';drainSlider.value=String(opts.drainFall);
 drainSlider.oninput=()=>setDrainFall(Number(drainSlider.value));
 drainLine.append(drainSlider);drainPanel.append(drainLine);
 el.append(drainPanel);
 const position=document.createElement('div');
 const sliders=[
 ['x','Sijainti X','Position X',-2,2,.05],
 ['z','Sijainti Z','Position Z',-2,2,.05],
 ['yaw','Kiertosuunta','Rotation',-Math.PI,Math.PI,.10],
 ['scale','Kohtauskoko','Scene size',.6,1.3,.05]
 ];
 const sliderElems={};
 for(const [id,fi,eng,min,max,step] of sliders){
  const line=document.createElement('label');line.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;min-height:36px';
  line.append(document.createTextNode(tr(fi,eng)));
  const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=opts[id];
  input.oninput=()=>setPosition({key:id,value:Number(input.value)});
  line.append(input);position.append(line);sliderElems[id]=input;
 }
 el.append(position);
 const checkGroup=document.createElement('details'),sub=document.createElement('summary');
 sub.textContent=tr('Näytettävät 3D-rakenteet','Visible 3D structures');
 checkGroup.append(sub);
 const checks=[];
 for(const [key,fi,eng] of groups){
  const label=document.createElement('label'),input=document.createElement('input');
  label.style.cssText='display:flex;align-items:center;gap:7px;min-height:33px';
  input.type='checkbox';input.checked=opts.visible[key];input.onchange=()=>setVisible(key,input.checked);
  label.append(input,document.createTextNode(tr(fi,eng)));checkGroup.append(label);checks.push([key,input]);
 }
 el.append(checkGroup);
 const node={isConnected:true,update:()=>{
  drainSlider.value=String(opts.drainFall);
  for(const [key,input] of checks)input.checked=opts.visible[key];
  for(const [key,input] of Object.entries(sliderElems))input.value=opts[key];
  check.checked=opts.enabled;
 }};
 controls.add(node);
 el.addEventListener('toggle',()=>{node.isConnected=el.isConnected;if(!node.isConnected)controls.delete(node)});
 parent.append(el);return el;
}
const status=()=>{
 const an=anchor();
 return{version:'D15c',enabled:opts.enabled,cityAvailable:inScene(),
  anchorId:an?.source||null,position:an?.position||null,triangles:polys().length,
  geometryGroups:Object.fromEntries(groups.map(([id])=>[id,base[id].length])),
  view:{...opts,visible:{...opts.visible}},drainage:{visualOnly:true,fallControl:opts.drainFall},time:timeline,studyReference:'user-supplied coastal residence composite'};
};
function gamePolygonsAt(position,yaw=0,scale=1){
 if(!Array.isArray(position)||position.length!==3||!position.every(finite)||!finite(yaw)||!finite(scale)||scale<=0)return[];
 const c=Math.cos(yaw),s=Math.sin(yaw),output=[];
 for(const [part,faces] of Object.entries(base))for(const f of faces){
  const vertices=f.v.map(([x,y,z])=>[position[0]+scale*(c*x-s*z),position[1]+scale*y,position[2]+scale*(s*x+c*z)]);
  output.push({v:vertices,c:f.c.slice(),kind:f.kind,part,unlit:f.unlit});
 }
 return output;
}
window.AstralWizardResidenceD15C=Object.freeze({
 version:'D15c',polygons:polys,gamePolygonsAt,onFrame,render,status,focus,boundsPoints,setPosition,setVisible,
 scenePlacement:anchor,setDrainFall,groups:()=>groups.map(([id,fi,eng])=>({id,fi,en:eng})),
 testing:{buildFaces:()=>Object.values(base).reduce((n,p)=>n+p.length,0),groups:()=>Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v.length]))}});
})();

