/* ASTRAL D17A — native XYZ MHD saucer, using the existing Astral 3D stroke editor. */
(()=>{'use strict';
if(window.AstralUfoD17A)return;
const G={name:'Astral MHD UFO D17A',id:'astral-ufo-d17a',diameterM:24,heightM:7};
const C={hull:'#78c9f7',seam:'#d4e9ff',rotor:'#d976ff',gold:'#ffbc6c',coil:'#ff943f',core:'#fb68fd',cyan:'#55f5ff',steel:'#6b90bc',glass:'#a8dfff',beam:'#9cfaff'};
const FI=()=>document.documentElement.lang!=='en',tr=(fi,en)=>FI()?fi:en;
const N=48,TAU=2*Math.PI;
let active=null,raf=0,sequence=0,toolbar=null;
let d17nFollowing=false,d17nButton=null,d17oQuickCamera=null;
const clean=v=>Number(v.toFixed(5));
function createParts(){
const id='ufo-d17a-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*100000).toString(36);
const list=[];let serial=0;
function line(label,group,color,points,width=.0035,beamIndex=null){
if(points.length<2)return;
const p={plane:1,points:points.map(q=>q.map(clean)),color,width,
name:tr(label[0],label[1]),sourceId:id+'-'+(++serial),
libraryModel:G.id,_n3:'n3-'+id+'-'+group,
ufoGroup:group,ufoPart:serial};
if(beamIndex!==null)p._ufoBeam=beamIndex;
list.push(p);return p;
}
function label(fi,en){return [fi,en]}
function ring(r,y,group,color,fi,en,segments=N,x=0,z=0,width=.0037){
const p=[];for(let j=0;j<=segments;j++){const a=j*TAU/segments;p.push([x+r*Math.cos(a),y,z+r*Math.sin(a)])}
return line(label(fi,en),group,color,p,width)
}
function arc(r,y,a0,a1,group,color,fi,en,count=12,width=.0037){
const p=[];for(let j=0;j<=count;j++){const a=a0+(a1-a0)*j/count;p.push([r*Math.cos(a),y,r*Math.sin(a)])}
return line(label(fi,en),group,color,p,width)
}
function rib(a,coords,group,color,fi,en,width=.0032){
return line(label(fi,en),group,color,coords.map(q=>[q[0]*Math.cos(a),q[1],q[0]*Math.sin(a)]),width);
}
const profile=[[.32,.26],[.48,.225],[.64,.16],[.82,.095],[1.01,.018],
[1.11,-.04],[1.08,-.13],[.93,-.18],[.74,-.21],[.55,-.235],[.32,-.18]];
profile.forEach((p,i)=>ring(p[0],p[1],'hull',i%2?C.steel:C.hull,
'Rungon poikkikehä '+(i+1),'Hull cross ring '+(i+1)));
for(let j=0;j<20;j++)rib(j*TAU/20,profile,'hull',j%5?C.steel:C.seam,'Kantava kaari '+(j+1),'Structural rib '+(j+1));
for(let j=0;j<16;j++){
const a=j*TAU/16,an=a+TAU/16;
line(label('Ulkokuoren paneelisauma '+(j+1),'Outer panel seam '+(j+1)),
'hull',C.hull,[[.85*Math.cos(a),.10,.85*Math.sin(a)],[1.09*Math.cos(a),-.07,1.09*Math.sin(a)],
[1.03*Math.cos(an),-.12,1.03*Math.sin(an)]]);}
for(let j=0;j<32;j++){
const a=j*TAU/32,b=(j+1)*TAU/32;
line(label('Metallinen runkolevy '+(j+1),'Upper metal hull panel '+(j+1)),
'surface',[C.hull,C.steel,C.seam][j%3],
[[.55*Math.cos(a),.206,.55*Math.sin(a)],
[.89*Math.cos(a),.086,.89*Math.sin(a)],
[.89*Math.cos(b),.086,.89*Math.sin(b)],
[.55*Math.cos(b),.206,.55*Math.sin(b)]],.002);
}
for(let j=0;j<16;j++){
const a=j*TAU/16,b=(j+1)*TAU/16;
line(label('Alakuoren suojalevy '+(j+1),'Lower hull protective panel '+(j+1)),
'surface',[C.steel,C.hull,C.gold,C.steel][j%4],
[[.52*Math.cos(a),-.229,.52*Math.sin(a)],
[.88*Math.cos(a),-.185,.88*Math.sin(a)],
[.88*Math.cos(b),-.185,.88*Math.sin(b)],
[.52*Math.cos(b),-.229,.52*Math.sin(b)]],.002);
}
for(let j=0;j<16;j++){
const a=j*TAU/16+.055,b=a+.255;
line(label('Matkustamon ikkunalasi '+(j+1),'Cockpit glazing '+(j+1)),
'glass',j%4===0?'#9cf1ee':'#7dbbda',
[[.36*Math.cos(a),.635,.36*Math.sin(a)],
[.46*Math.cos(a),.425,.46*Math.sin(a)],
[.46*Math.cos(b),.425,.46*Math.sin(b)],
[.36*Math.cos(b),.635,.36*Math.sin(b)]],.002);
}
[.94,1.00,1.075,1.13].forEach((r,i)=>ring(r,-.065,'rotor',i%2?C.gold:C.rotor,
'Pyörivä ulkorengas '+(i+1),'Rotating outer annulus '+(i+1),64,0,0,.006));
for(let j=0;j<16;j++){
const a=j*TAU/16;
arc(1.045,-.068,a+.018,a+.25,'rotor',C.rotor,'Roottorin valojuova '+(j+1),'Rotor luminous segment '+(j+1),7,.007);
line(label('Roottorin siipi '+(j+1),'Rotor blade '+(j+1)),
'rotor',C.gold,[[.90*Math.cos(a),-.055,.90*Math.sin(a)],
[1.09*Math.cos(a+.14),-.05,1.09*Math.sin(a+.14)],
[1.06*Math.cos(a+.24),-.035,1.06*Math.sin(a+.24)]]);}
for(let j=0;j<24;j++){
const a=j*TAU/24,r0=.79,r1=.94,span=.19;
line(label('Metallipaneelin uritus '+(j+1),'Metal panel etching '+(j+1)),
'surface',j%3?C.steel:C.hull,
[[r0*Math.cos(a),.105,r0*Math.sin(a)],[r1*Math.cos(a+.04),.043,r1*Math.sin(a+.04)],
[r1*Math.cos(a+span),.041,r1*Math.sin(a+span)]],.0029);
}
for(let j=0;j<16;j++){
const a=j*TAU/16+.11;
arc(.51,.205,a,a+.16,'surface',j%2?C.glass:C.cyan,
'Kupolin pintakuvio '+(j+1),'Canopy surface line '+(j+1),5,.0027);
}
for(let j=0;j<16;j++){
const a=j*TAU/16,tip=.96;
line(label('Moottorin pyörivä nuolimerkki '+(j+1),'Spinning rotor marker '+(j+1)),
'rotor',j%2?C.cyan:C.gold,[
[tip*Math.cos(a),-.05,tip*Math.sin(a)],
[(tip+.075)*Math.cos(a+.09),-.055,(tip+.075)*Math.sin(a+.09)],
[(tip+.02)*Math.cos(a+.20),-.05,(tip+.02)*Math.sin(a+.20)]
],.007);
}
[.08,.20,.32,.42,.49].forEach((r,i)=>ring(r,[.82,.78,.70,.55,.33][i],'cockpit',i%2?C.glass:C.cyan,
'Ohjaamon kupolikehä '+(i+1),'Cockpit canopy ring '+(i+1),40));
for(let j=0;j<8;j++)rib(j*TAU/8,[[.08,.82],[.20,.78],[.32,.70],[.42,.55],[.49,.33]],'cockpit',
C.glass,'Kupolin tukikaari '+(j+1),'Canopy support '+(j+1));
for(const side of [-1,1]){
const x=side*.17,z=.02;
line(label(side<0?'Taikurin istuin':'Avustajan istuin',side<0?'Magician seat':'Assistant seat'),
'cockpit',C.gold,[[x-.085,.32,z-.13],[x-.085,.43,z-.13],[x+.085,.43,z-.13],
[x+.085,.32,z-.13],[x+.085,.29,z+.10],[x-.085,.29,z+.10],[x-.085,.32,z-.13]],.005);
}
line(label('Pupun istuin','Rabbit seat'),'cockpit',C.gold,[[-.09,.20,.18],[-.09,.32,.18],[.09,.32,.18],[.09,.20,.18],[.09,.18,.38],[-.09,.18,.38],[-.09,.20,.18]],.005);
line(label('Ohjauspöytä','Flight console'),'cockpit',C.cyan,
[[-.30,.30,-.26],[-.22,.26,-.39],[.22,.26,-.39],[.30,.30,-.26]],.006);
for(let j=0;j<10;j++){
const a=j*Math.PI/10,rr=.135,p=[];
for(let k=0;k<=N;k++){const t=k*TAU/N;p.push([rr*Math.cos(t)*Math.cos(a),rr*Math.sin(t)+.015,rr*Math.cos(t)*Math.sin(a)])}
line(label('Energiaytimen kenttä '+(j+1),'Energy field ring '+(j+1)),'core',j%2?C.core:C.gold,p,.0045);
}
for(let j=0;j<8;j++){
const ang=j*TAU/8,xx=.67*Math.cos(ang),zz=.67*Math.sin(ang);
for(let k=0;k<3;k++)ring(.09+k*.026,-.045+(k-1)*.025,'coil',
k===1?C.coil:C.gold,'Magneettikela '+(j+1)+' / '+(k+1),
'Magnetic coil '+(j+1)+' / '+(k+1),20,xx,zz,.005);
}
for(let j=0;j<12;j++){
const a=j*TAU/12;
rib(a,[[.13,-.015],[.42,-.12],[.72,-.15],[.91,-.13]],'power',j%3?C.cyan:C.gold,
'Virta- ja jäähdytyskanava '+(j+1),'Power and cooling conduit '+(j+1),.004);
}
for(let j=0;j<12;j++){
const a=j*TAU/12,r=1.07;
line(label('360 asteen anturi '+(j+1),'360-degree sensor '+(j+1)),
'sensor',C.cyan,[[r*Math.cos(a),.035,r*Math.sin(a)],[(r+.045)*Math.cos(a),.065,(r+.045)*Math.sin(a)]],.008);
}
for(let j=0;j<4;j++){
const a=j*TAU/4+Math.PI/4;
rib(a,[[.65,-.19],[.65,-.41],[.72,-.48]],'landing',C.steel,
'Laskeutumisjalka '+(j+1),'Landing strut '+(j+1),.006);
arc(.72,-.48,a-.07,a+.07,'landing',C.gold,
'Laskeutumisjalan tassu '+(j+1),'Landing foot '+(j+1),6,.009);
}
[.25,.34,.43].forEach((r,i)=>ring(r,-.26-i*.032,'emitter',i===1?C.cyan:C.gold,
'Noutosäteen projektorikehä '+(i+1),'Tractor beam emitter '+(i+1),48,0,0,.006));
for(let i=0;i<9;i++)line(label('Noutosäteen säie '+(i+1),'Beam filament '+(i+1)),
'beam',C.beam,[[0,-.33,0],[0,-.33,0]],.004,i);
return {id,list};
}
function rebind(){
if(active?.parts?.length)return active;
const crafts=window.AstralUfoTransportD17D?.crafts?.()||[];
const scene=crafts.at(-1);
if(!scene)return null;
const list=scene.parts;
const base=list.map(p=>p.points.map(q=>q.slice()));
const anchor=list[0].points[0][0]-.32;
for(const p of list)if((p.ufoGroup==='surface'||p.ufoGroup==='glass')&&p.points.length>=3&&!p._ufoMaterial){
p.edges=p.points.map((_,i)=>[i,(i+1)%p.points.length]);
p._ufoMaterial=p.skin||window.AstralSkin?.fit?.(p,p.ufoGroup==='glass'?'glass':'solid')||null;
p.skin=showTextures?p._ufoMaterial:null;
}
active={id:scene.id,parts:list,base,anchor,createdAt:Date.now(),progress:0,playing:false};
status(tr('Aiempi 3D-alus palautettu: ','Existing 3D craft reattached: ')+list.length+' '+tr('osaa','parts'));
return active;
}
function insert(){
if(rebind())return true;
if(typeof window.astralInsertDragon!=='function'||typeof window.AstralDragonParts!=='function')return result(false,tr('Avaa ensin Astralin 3D-liitutaulu.','Open Astral 3D board first.'));
const made=createParts();const prev=window.AstralDragonParts;
try{window.AstralDragonParts=()=>made.list;
for(const part of made.list)if((part.ufoGroup==='surface'||part.ufoGroup==='glass')&&part.points.length>=3){
part.edges=part.points.map((_,i)=>[i,(i+1)%part.points.length]);
part.skin=window.AstralSkin?.fit?.(part,part.ufoGroup==='glass'?'glass':'solid')||null;
part._ufoMaterial=part.skin;
}
const okay=window.astralInsertDragon();
if(!okay)return result(false,tr('3D-taululla ei ole tilaa alukselle.','Not enough room on the 3D board.'));
const originalByPoint=made.list.map(p=>p.points.map(q=>q.slice()));
const anchor=made.list[0].points[0][0]-.32;
active={id:made.id,parts:made.list,base:originalByPoint,anchor,createdAt:Date.now(),progress:0,playing:false};
status(tr('Alus lisätty oikeana 3D-objektina: ','Native 3D saucer inserted: ')+made.list.length+' '+tr('osaa','parts'));
return true;
}finally{window.AstralDragonParts=prev;}
}
function result(ok,msg){status(msg);return ok}
function status(msg){
const el=document.getElementById('astral-ufo-status-d17a');
if(el&&el.textContent!==msg)el.textContent=msg;
}
function assignXYZ(part,index,x,y,z){
const p=part.points[index];
if(!p)part.points[index]=[clean(x),clean(y),clean(z)];
else {p[0]=clean(x);p[1]=clean(y);p[2]=clean(z);}
}
function findActor(pattern){
const b=window.AstralAnimationBridge;
if(!b?.entities)return null;
const e=b.entities().find(x=>pattern.test(x.name||'')&&!String(x.id).includes('ufo-d17a'));
if(!e)return null;const c=b.actorCenter?.(e.id);
return c&&c.every(Number.isFinite)?{entity:e,center:c}:null;
}
let roofAnchor=null,showTextures=true;
const lerp=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const slot={rabbit:[0,.30,.28],magician:[-.19,.37,.01],assistant:[.19,.37,.01]};
const roleName={rabbit:['pupu','rabbit'],magician:['taikuri','magician'],assistant:['avustaja','assistant']};
function world(){return window.AstralUfoTransportD17D}
function setRoof(){
const candidate=world()?.dock?.();
if(!candidate?.ok)return result(false,tr('Taikurin talon oikeaa kattogeometriaa ei löytynyt: ','Actual Wizard-house roof geometry not found: ')+(candidate?.reason||'roof-not-found'));
roofAnchor=candidate.roof.id;
status(tr('Katto tunnistettu ja laskeutumisjalat sovitettu: ','Roof detected and landing feet aligned: ')+candidate.roof.name);
return true;
}
function prepare(){
if(!active&& !insert())return [];
if(!world()?.capture)return [];
const sizing=world()?.scaleActors?.();
if(sizing&&!sizing.ok){status(tr('Hahmojen mittakaavaa ei voitu vahvistaa.','Character scale could not be verified.'));return [];}
const values=world().capture(),avail=values.filter(x=>x.found);
const names=avail.map(x=>x.name).join(', ');
status(avail.length?tr('Löydetty: ','Found: ')+names:tr('Matkustajia ei löydy 3D-kohtauksesta.','No passengers found in the 3D scene.'));
return values;
}
function makeRoute(){
const values=prepare().filter(x=>x.found),remaining=values.slice();
const dock=world()?.dock?.();
const flightCeiling=dock?.ok?dock.roof.ridgeY+1.12:.35;
const origin=[active.anchor,Math.max(.35,flightCeiling),0],route=[];
let cur=origin.slice(),elapsed=0;
while(remaining.length){
remaining.sort((a,b)=>{
if(a.role==='rabbit'&&b.role!=='rabbit')return 1;
if(b.role==='rabbit'&&a.role!=='rabbit')return -1;
const da=Math.hypot(...a.center.map((v,i)=>v-cur[i]));
const db=Math.hypot(...b.center.map((v,i)=>v-cur[i]));
return da-db;
});
const p=remaining.shift(),to=[p.center[0],Math.max(p.center[1]+1.10,flightCeiling),p.center[2]];
route.push({role:p.role,name:p.name,from:cur.slice(),to:to.slice(),origin:p.center.slice(),
flightStart:elapsed,flightEnd:elapsed+5,beamEnd:elapsed+8.6});
elapsed+=8.6;cur=to;
}
const roof=dock?.ok?dock:null;
active.plan={route,start:origin,last:cur,roof,arrival:elapsed+4,total:elapsed+11,roles:values.map(x=>x.role)};
active.exitMode=null;
active.progress=0;
return route;
}
// D17N: Optional spectator chase-camera. The native free camera stays the default.
function d17nCameraPose(ship){
 const cam=window.AstralRiderCameraD10,math=window.AstralCameraD08e;
 if(!cam?.follow||!math?.lookAt||!Array.isArray(ship))return false;
 const eye=[ship[0]+1.7,ship[1]+.87,ship[2]+2.45];
 const angle=math.lookAt(eye,[ship[0],ship[1]+.08,ship[2]]);
 if(!angle)return false;
 cam.follow({eye,yaw:angle.yaw,pitch:angle.pitch,allowFreeMode:true});
 return !!cam.status?.().lockedToHead;
}
// D17O: Small on-screen spectator camera control, only when the UFO is in a native 3D show.
function d17oSyncCameraControl(){
 if(!d17oQuickCamera)return;
 const scene=!!active?.plan&&!!active?.ship&&!!window.AstralBoard3D?.getStatus?.()?.active;
 d17oQuickCamera.hidden=!scene||!!toolbar?.open;
 const label=d17nFollowing?tr('Vapaa kamera','Free camera'):tr('Seuraa UFO:a','Follow UFO');
 if(d17oQuickCamera.textContent!==label)d17oQuickCamera.textContent=label;
 d17oQuickCamera.setAttribute('aria-pressed',String(d17nFollowing));
}
function d17nSetFollow(on){
 if(!on){
  const was=d17nFollowing;
  d17nFollowing=false;
  window.AstralRiderCameraD10?.release?.();
  if(d17nButton){d17nButton.setAttribute('aria-pressed','false');d17nButton.textContent=tr('Kamera: vapaa','Camera: free');}
  d17oSyncCameraControl();
  if(was)status(tr('Vapaa 3D-kamera palautettu.','Free 3D camera restored.'));
  return true;
 }
 if(!active?.plan||!active.ship)return result(false,tr('Aloita UFO-lento ennen seurantaa.','Start the UFO flight before enabling camera follow.'));
 const ok=d17nCameraPose(active.ship);
 if(!ok)return result(false,tr('Seurantakamera ei ole käytettävissä nykyisessä näkymässä.','Chase camera unavailable in current view.'));
 d17nFollowing=true;
 if(d17nButton){d17nButton.setAttribute('aria-pressed','true');d17nButton.textContent=tr('Kamera: seuraa UFO:a','Camera: follow UFO');}
 d17oSyncCameraControl();
 status(tr('Seurantakamera käytössä – valitse Vapaa kamera palataksesi.','Chase camera active – choose free camera to leave.'));
 return true;
}
function pose(seconds){
if(!active?.plan)return false;
const m=active,D=m.plan.total,t=Math.max(0,Math.min(D,seconds)),route=m.plan.route,roof=m.plan.roof;
let ship=m.plan.start.slice(),beamRole=null,beamPoint=null,beamStrength=0;
for(const p of route){
if(t<p.flightStart)break;
if(t<p.flightEnd){const f=smooth((t-p.flightStart)/5);ship=p.from.map((v,i)=>lerp(v,p.to[i],f));break;}
ship=p.to.slice();
if(t<p.beamEnd){beamRole=p.role;beamStrength=smooth((t-p.flightEnd)/3.6);break;}
}
if(t>=m.plan.arrival){
const p=smooth((t-m.plan.arrival)/7);
const end=roof?.ok?roof.center:[ship[0]+.35,ship[1]-.28,ship[2]];
ship=m.plan.last.map((v,i)=>lerp(v,end[i],p));
}
const yaw=.08*Math.sin(t*.21)*(roof?.ok?1-smooth((t-(D-7))/7):1),cs=Math.cos(yaw),sn=Math.sin(yaw);
for(const p of route){
if(t<p.flightEnd)continue;
const seat=slot[p.role],aboard=[ship[0]+seat[0]*cs-seat[2]*sn,ship[1]+seat[1],ship[2]+seat[0]*sn+seat[2]*cs];
const amount=smooth((t-p.flightEnd)/3.6);
const center=t<p.beamEnd?p.origin.map((v,i)=>lerp(v,aboard[i],amount)):aboard;
if(!world()?.move?.(p.role,center,t<p.beamEnd?'boarding':'onboard',yaw*amount)){
m.playing=false;m.autoDisembark=false;status(tr('Matkustajan siirto epäonnistui: ','Passenger movement failed: ')+p.role);m.transportError=p.role;return false;
}
if(beamRole===p.role)beamPoint=center;
}
const spin=t<Math.max(0,D-3)?t*2.5:(D-3)*2.5+2.5*3*smooth((t-(D-3))/3);
let landingIndex=0;
for(let i=0;i<m.parts.length;i++){
const part=m.parts[i],original=m.base[i];
const rotor=part.ufoGroup==='rotor',texture=part.ufoGroup==='surface';
if(part.ufoGroup==='beam'){
const a=(part._ufoBeam||0)*TAU/9,from=[ship[0],ship[1]-.34,ship[2]];
const end=beamPoint||from;
const r=beamRole?(.08+.1*beamStrength):0;
assignXYZ(part,0,from[0],from[1],from[2]);
assignXYZ(part,1,end[0]+r*Math.cos(a),end[1],end[2]+r*Math.sin(a));
continue;
}
if(texture)part.skin=showTextures?(part._ufoMaterial||null):null;
const ca=Math.cos(spin),sa=Math.sin(spin);
let leg=0,legBlend=0;
if(part.ufoGroup==='landing'){
leg=Math.floor(landingIndex++/2);
legBlend=roof?.ok?smooth((t-(m.plan.total-5))/5):0;
}
for(let j=0;j<original.length;j++){
const q=texture&&!showTextures?original[0]:original[j];
let x=q[0]-m.anchor,y=q[1],z=q[2];
if(rotor){const xx=x*ca-z*sa;z=x*sa+z*ca;x=xx;}
if(part.ufoGroup==='landing'){
const footFraction=Math.max(0,Math.min(1,(-y-.19)/.29));
const ext=roof?.ok?(roof.legs[leg]||0):0;
y+=footFraction*((1-legBlend)*.12-legBlend*ext);
}
assignXYZ(part,j,x*cs-z*sn+ship[0],y+ship[1],x*sn+z*cs+ship[2]);
}
}
m.progress=t;m.ship=ship.slice();m.playing=t<D;
if(d17oQuickCamera?.hidden && !toolbar?.open)d17oSyncCameraControl();
if(d17nFollowing&&!d17nCameraPose(m.ship))d17nSetFollow(false);
window.AstralAnimationBridge?.invalidate?.();
if(t===D){
if(raf)cancelAnimationFrame(raf);raf=0;
status(roof?tr('Matkustajat kyydissä, UFO katolla.','Passengers aboard, craft at roof.'):
tr('Matkustajat kyydissä, UFO saapui.','Passengers aboard, UFO arrived.'));
if(m.autoDisembark){
m.autoDisembark=false;
drop();
}
}else if(beamRole)status(tr('Noutosäde: ','Tractor beam: ')+(roleName[beamRole]?.[FI()?0:1]||beamRole));
else status(tr('Lento käynnissä, roottori pyörii.','Flying, rotor spinning.'));
return true;
}
let completeShowBusy=false;
async function completeShow(){
if(completeShowBusy)return result(false,tr('Esityksen valmistelu on jo käynnissä.','Show setup is already running.'));
if(!window.AstralBoard3D?.getStatus?.()?.active)
return result(false,tr('Avaa ensin Astralin 3D-liitutaulu.','Open the native Astral 3D board first.'));
completeShowBusy=true;
try{
const bridge=window.AstralAnimationBridge;
if(!bridge?.entities||!world()?.roof)return result(false,tr('3D-hahmojen ja talon työkalut eivät ole vielä käytettävissä.','3D characters and house tools are not ready.'));
if(!world().roof()){
status(tr('Valmistellaan muokattavaa taikurin taloa ja kattoa…','Preparing the editable house and roof…'));
if(!window.AstralWizardStarterD16K?.complete)return result(false,tr('Taikurin talon työkalu puuttuu.','The Wizard house tool is missing.'));
const home=await window.AstralWizardStarterD16K.complete();
if(!home?.ok||!world().roof())return result(false,tr('Katon luonti ei onnistunut. Nykyinen työ säilyy.','Roof creation failed. Existing work has been preserved.'));
}
const actors=()=>bridge.entities();
if(!actors().some(e=>/^(?:Taikuri|Magician)$/i.test(e.name||''))||
!actors().some(e=>/^(?:Jänö|Pupu|Rabbit)$/i.test(e.name||''))){
status(tr('Lisätään taikuri ja pupu samaan 3D-kohtaukseen…','Adding magician and rabbit to the same 3D scene…'));
const wizard=window.AstralMagicianD16V?.setup?.();
if(!wizard?.ok)return result(false,tr('Taikurin tai pupun valmistelu epäonnistui.','Magician or rabbit setup failed.'));
}
if(!actors().some(e=>/^(?:Taikurin apulainen|Avustaja|Assistant|Magician assistant)$/i.test(e.name||''))){
status(tr('Lisätään avustaja oikeana XYZ-hahmona…','Adding the assistant as a native XYZ character…'));
const assistant=window.AstralAssistantD16L?.addAssistant?.(true);
if(!assistant?.ok)return result(false,tr('Avustajan lisääminen epäonnistui.','Assistant insertion failed.'));
}
// Release the general animator without reverting the currently displayed XYZ cast.
if(window.AstralAnimator?.scene?.().enabled){
bridge.freezeUfoPose?.();window.AstralAnimator.exit();
}
const houseMaterials=world()?.decorateHouse?.();
if(!houseMaterials?.ok)return result(false,tr('Talon pintamateriaalien luonti epäonnistui: ','House materials could not be created: ')+(houseMaterials?.reason||'missing'));
const scaled=world()?.scaleActors?.();
if(!scaled?.ok)return result(false,tr('Hahmojen mittakaavan korjaus keskeytyi.','Character scale adjustment could not finish.'));
if(!insert())return false;
const fit=world()?.cabinFit?.();
if(fit&&!fit.ok)return result(false,tr('Matkustamo tarvitsee lisätilaa: ','Cabin clearance failed: ')+(fit.reason||'?'));
const all=world().capture();
if(!['rabbit','magician','assistant'].every(role=>all.some(p=>p.role===role&&p.found)))
return result(false,tr('Kaikkia kolmea matkustajaa ei löytynyt.','All three passengers could not be located.'));
const dock=world().dock();
if(!dock?.ok)return result(false,tr('Kattolaskun kohdistus ei onnistunut: ','Roof landing alignment failed: ')+(dock?.reason||'unknown'));
if(!play())return false;
d17oSyncCameraControl();
active.autoDisembark=true;
active.fullShow=true;
window.AstralViewModesD14A?.setMode?.('free');
window.AstralCameraControlsD08e?.enable?.(true);
frameOpening();
status(tr('Koko UFO-esitys alkoi: nouto, lento, kattolasku ja poistuminen.','Full UFO show started: pickup, flight, roof landing, and disembarkation.'));
return true;
}catch(err){
return result(false,tr('Esityksen valmistelu epäonnistui: ','Show setup failed: ')+String(err?.message||err));
}finally{completeShowBusy=false;}
}
function frameOpening(){
const p=active?.plan;if(!p)return false;
const points=p.route.flatMap(r=>[r.origin,r.to]);
for(const x of [-1.2,1.2])for(const y of [-.50,.85])for(const z of [-1.2,1.2])points.push([p.start[0]+x,p.start[1]+y,p.start[2]+z]);
const r=p.roof?.roof;
if(r)for(const x of [-r.halfLength,r.halfLength])for(const z of [-r.halfWidth,r.halfWidth])for(const y of [r.eaveY-2.4,r.ridgeY])points.push([r.center[0]+x*r.axis[0]+z*r.cross[0],y,r.center[2]+x*r.axis[1]+z*r.cross[1]]);
return window.AstralCameraControlsD08e?.frameUfo?.(points);
}
function play(){
if(!active&&!insert())return false;
stop(true);
const route=makeRoute();
if(!route.length)return result(false,tr('Lisää 3D-kohtaukseen ensin jokin matkustaja.','Add at least one passenger to the 3D scene.'));
active.transportError=null;pose(0);const started=performance.now();sequence++;const seq=sequence;
const tick=now=>{if(seq!==sequence)return;pose((now-started)/1000);if(active?.playing)raf=requestAnimationFrame(tick)};
raf=requestAnimationFrame(tick);return true;
}
function setExitBeam(target){
if(!active)return;
const m=active,ship=m.ship||[m.anchor,.35,0],beams=m.parts.filter(x=>x.ufoGroup==='beam');
for(let j=0;j<beams.length;j++){
const p=beams[j],theta=j*TAU/Math.max(1,beams.length);
const from=[ship[0],ship[1]-.34,ship[2]];
assignXYZ(p,0,from[0],from[1],from[2]);
if(target)assignXYZ(p,1,target[0]+.08*Math.cos(theta),target[1],target[2]+.08*Math.sin(theta));
else assignXYZ(p,1,from[0],from[1],from[2]);
}
}
function updateExit(seconds){
if(!active?.exitAnimation)return false;
const m=active,scene=m.exitAnimation;
const t=Math.max(0,Math.min(scene.duration,seconds));
const bridge=world(),parts=scene.places,each=scene.each;
let highlighted=null,highlightRole=null;
for(let i=0;i<parts.length;i++){
const p=parts[i],start=scene.origins.get(p.role),local=t-i*each;
if(!start||local<0)continue;
let target;
if(local>=each)target=p.center;
else{
const f=local/each;
const liftY=Math.max(m.ship[1]+1.25,scene.roofRidge+1.30,p.center[1]+1.20);
const first=[start[0],liftY,start[2]];
const second=[p.center[0],liftY,p.center[2]];
if(f<.25){const a=smooth(f/.25);target=start.map((v,j)=>lerp(v,first[j],a));}
else if(f<.66){const a=smooth((f-.25)/.41);target=first.map((v,j)=>lerp(v,second[j],a));}
else {const a=smooth((f-.66)/.34);target=second.map((v,j)=>lerp(v,p.center[j],a));}
highlighted=target.slice();highlightRole=p.role;
}
bridge.move(p.role,target,'dropping');
}
setExitBeam(highlighted);
window.AstralAnimationBridge?.invalidate?.();
m.exitElapsed=t;
if(t>=scene.duration-1e-6){
if(raf)cancelAnimationFrame(raf);raf=0;sequence++;
const committed=bridge.dropTargets(parts);
if(!committed){
status(tr('Poistumisen tallennus epäonnistui. Palauta tila ja kokeile uudelleen.','Unable to commit disembarkation. Reset and retry.'));
m.exitAnimating=false;return false;
}
m.exitMode=scene.mode;m.exitAnimating=false;m.exitAnimation=null;m.playing=false;
setExitBeam(null);window.AstralAnimationBridge?.invalidate?.();
status(scene.mode==='roof'
?tr('Matkustajat poistettu katolle.','Passengers disembarked on roof.')
:tr('Matkustajat poistettu hallitusti talon edustalle.','Passengers disembarked outside the house.'));
}else status(tr('Poistumissäde: ','Disembarkation beam: ')+(roleName[highlightRole]?.[FI()?0:1]||tr('matkustajat','passengers')));
return true;
}
function drop(){
if(active?.exitAnimating)return result(false,tr('Poistuminen on jo käynnissä.','Disembarkation in progress.'));
if(!active?.plan)return result(false,tr('Esitä lento ennen kyydistä poistumista.','Play flight before disembarking.'));
if(active.progress<active.plan.total-.06)
return result(false,tr('Lento tai lasku on kesken. Jätä matkustajat vasta perillä.','Flight or landing not complete. Disembark at destination.'));
if(raf){cancelAnimationFrame(raf);raf=0;sequence++;}
const bridge=world(),dock=active.plan.roof;
const roofPlan=dock?.ok?bridge?.exitPlan?.(dock):null;
const plan=roofPlan?.ok?{...roofPlan,mode:'roof'}:bridge?.yardExit?.(dock,active.ship);
if(!plan?.ok)return result(false,tr('Matkustajille ei löytynyt turvallista poistumispaikkaa: ','No validated disembarkation positions: ')+(plan?.reason||'unavailable'));
if(active.exitAnimating)return result(false,tr('Poistumisanimaatio on jo käynnissä.','Disembarkation already running.'));
const current=new Map(bridge.status().map(x=>[x.role,x.center.slice()]));
const places=plan.places.filter(p=>current.has(p.role));
if(!places.length)return result(false,tr('Matkustajia ei ole kyydissä.','No passengers aboard.'));
const perPerson=3.1;
active.exitAnimation={places,mode:plan.mode,origins:current,each:perPerson,duration:perPerson*places.length,
roofRidge:dock?.roof?.ridgeY??0};
active.exitAnimating=true;active.exitElapsed=0;
const started=performance.now(),mySeq=++sequence;
function frame(now){if(mySeq!==sequence||!active?.exitAnimation)return;updateExit((now-started)/1000);
if(active?.exitAnimating)raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
status(tr('Matkustajien poistuminen alkoi.','Passenger disembarkation started.'));
return true;
}
function stop(reset=true){
d17nSetFollow(false);
sequence++;if(raf)cancelAnimationFrame(raf);raf=0;
if(active){
active.autoDisembark=false;active.playing=false;active.exitAnimating=false;active.exitAnimation=null;
if(reset){
world()?.restore?.();active.plan=null;active.exitMode=null;
active.parts.forEach((p,i)=>{p.points=active.base[i].map(q=>q.slice());if(p.ufoGroup==='surface'||p.ufoGroup==='glass')p.skin=showTextures?(p._ufoMaterial||null):null;});
window.AstralAnimationBridge?.invalidate?.();
}
}
d17oSyncCameraControl();
}
function toggleTexture(){
showTextures=!showTextures;
if(active?.plan&&!active.exitMode&&!active.exitAnimating)pose(active.progress);
else if(active)active.parts.forEach((p,i)=>{
if(p.ufoGroup!=='surface'&&p.ufoGroup!=='glass')return;
if(showTextures){
p.points=(p._ufoDisplayPoints||active.base[i]).map(q=>q.slice());
p.skin=p._ufoMaterial||null;
}else{
p._ufoDisplayPoints=p.points.map(q=>q.slice());
p.points=p.points.map(()=>p.points[0].slice());
p.skin=null;
}
});
window.AstralAnimationBridge?.invalidate?.();
status(showTextures?tr('Metallipinnat näkyvissä.','Metal textures visible.'):
tr('Pintakuviointi piilotettu, roottori näkyy.','Surface details hidden, rotor visible.'));
return showTextures;
}
function download(){if(!active)return result(false,tr('Lisää alus ensin.','Add the saucer first.'));
const scene={format:'ASTRAL_3D_DRAWING',version:1,planes:[{id:1,yaw:-.28,pitch:-.2}],
strokes:active.parts.map((p,i)=>{const q={...p,points:active.base[i].map(a=>a.slice())};delete q._ufoBeam;return q;})};
const blob=new Blob([JSON.stringify(scene)],{type:'application/json'}),url=URL.createObjectURL(blob);
const a=document.createElement('a');a.href=url;a.download='Astral_MHD_UFO_D17A_3D.json';a.click();
setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
function mount(){
if(toolbar)return;
const el=document.createElement('details');el.id='astral-ufo-d17a';
el.style.cssText='position:fixed;right:8px;bottom:60px;z-index:1500;max-width:min(94vw,325px);border:1px solid #6b92b8;border-radius:10px;background:#091b2bf2;color:#fff;padding:7px;font:13px system-ui;box-shadow:0 4px 14px #0008';
const sum=document.createElement('summary');sum.textContent=tr('🛸 Ajoneuvo · 3D','🛸 Vehicle · 3D');sum.style.cursor='pointer';
const panel=document.createElement('div');panel.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin-top:8px';
function btn(fi,en,fn){const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.style.cssText='background:#274a6c;border:1px solid #648abb;border-radius:6px;color:#fff;padding:7px;min-height:36px';b.onclick=fn;panel.append(b);}
btn('★ Koko UFO-esitys','★ Full UFO show',()=>{completeShow();});
btn('Luo 3D-alus','Create 3D saucer',insert);
btn('Aseta kattopiste','Set roof target',setRoof);
btn('Hae matkustajat','Find passengers',prepare);
btn('Esitä lento','Play flight',play);
btn('Kamera: vapaa','Camera: free',()=>d17nSetFollow(!d17nFollowing));
d17nButton=panel.lastElementChild;
d17nButton.setAttribute('aria-pressed','false');
btn('Jätä kyydistä','Disembark',drop);
btn('Pintakuviot päälle / pois','Textures on / off',toggleTexture);
btn('Talon pintamateriaalit','House materials',()=>{
const decorated=world()?.decorateHouse?.();
if(!decorated?.ok)return result(false,tr('Talon pintamateriaaleja ei voitu avata.','Could not open house materials.'));
const toggled=world()?.toggleHouseMaterials?.();
status(toggled?.ok
?(toggled.visible?tr('Talon pintamateriaalit näkyvät.','House materials visible.'):tr('Talon pintamateriaalit piilotettu.','House materials hidden.'))
:tr('Talon pintamateriaaleja ei voitu vaihtaa.','Could not toggle house materials.'));
return !!toggled?.ok;
});
btn('Pysäytä / palauta','Stop / reset',()=>stop(true));
btn('Vie 3D-projekti','Export 3D project',download);
const msg=document.createElement('div');msg.id='astral-ufo-status-d17a';msg.style.cssText='margin-top:5px;color:#a2d7eb';msg.textContent=tr('Avaa 3D ja lisää alus.','Open 3D and add vehicle.');
el.append(sum,panel,msg);document.body.append(el);toolbar=el;
const quick=document.createElement('button');quick.type='button';quick.id='astral-ufo-camera-d17o';
quick.setAttribute('aria-label',tr('UFO:n kameravalinta','UFO camera choice'));
quick.style.cssText='position:fixed;left:8px;bottom:108px;z-index:1497;max-width:42vw;min-height:44px;padding:8px 11px;border:1px solid #b5dbf0;border-radius:22px;background:#12344def;color:#ecf7ff;font:600 12px system-ui;box-shadow:0 2px 8px #0008;touch-action:manipulation';
quick.addEventListener('click',()=>d17nSetFollow(!d17nFollowing));
document.body.append(quick);d17oQuickCamera=quick;
el.addEventListener('toggle',d17oSyncCameraControl);
d17oSyncCameraControl();
}
if(!window.AstralSeikkaMode){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();}
function diagnostics(){
if(!active)return {parts:0};
const groups={};
for(const p of active.parts)groups[p.ufoGroup]=(groups[p.ufoGroup]||0)+1;
return {parts:active.parts.length,groups,
solidPanels:active.parts.filter(p=>p.ufoGroup==='surface'&&p.skin?.kind==='solid').length,
glassPanels:active.parts.filter(p=>p.ufoGroup==='glass'&&p.skin?.kind==='glass').length,
rotorPoints:active.parts.find(p=>p.ufoGroup==='rotor')?.points.slice(0,3).map(x=>x.slice())||[],
texturedTriangleCount:active.parts.filter(p=>p.ufoGroup==='surface'&&p.skin?.kind==='solid').reduce((n,p)=>n+window.AstralSkin.polygons(p).length,0)};
}
window.AstralUfoD17A=Object.freeze({version:'R6-D17S',transportActive:()=>!!(active?.playing||active?.exitAnimating),frameOpening,setCameraFollow:d17nSetFollow,cameraFollowStatus:()=>({following:d17nFollowing,locked:!!window.AstralRiderCameraD10?.status?.().lockedToHead}),metadata:()=>({...G}),makeParts:createParts,
insert,rebind,play,completeShow,prepare,drop,seekExit:updateExit,toggleTexture,stop,diagnostics,seek:(seconds)=>{if(!active||!Number.isFinite(seconds))return false;pose(seconds);return true;},download,status:()=>({modelId:G.id,parts:active?.parts.length||0,playing:!!active?.playing,seconds:active?.progress||0,exitAnimating:!!active?.exitAnimating,exitSeconds:active?.exitElapsed||0,fullShow:!!active?.fullShow,autoDisembark:!!active?.autoDisembark,roofLinked:!!active?.plan?.roof,exitMode:active?.exitMode||null,transportError:active?.transportError||null,passengers:world()?.status?.()||[],textures:showTextures,ship:active?.ship||null,route:active?.plan?.route.map(x=>x.role)||[]})});
})();
