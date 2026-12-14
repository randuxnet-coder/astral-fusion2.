/* Astral D16K — native Taikurin talo starter in existing K04h Mallit.
   Uses D16B room/equipment geometry, D16C links and D16I atomic XYZ edits.
   New model backs up the previous project and opens a clean 3D scene. */
(()=>{'use strict';
if(window.AstralWizardStarterD16K)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
const KEY='astral.d16k.wizard.starter.v1';
const PENDING='astral.d16k.pending.v1';
const BACKUP='astral.d16k.previous-work.v1';
const META='astral.d16k.structure.v1';
const keys=[
 'astral.3d.draft.02cl.v1',
 'astral.house.objects.d16b.v1',
 'astral.house.links.d16c.v1',
 'astral.house.layout.d16j.v1',
 'astral.animation.scene.d05a.v1',
 'astral.d16c.initial-city-once.v1',
 KEY,META
];
let installed=false,running=false,last=null;
const $=id=>document.getElementById(id);
const records=()=>window.AstralHouseObjectsD16B?.records?.()||[];
const active=()=>document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
const say=msg=>{
 const el=$('d16k-note');if(el)el.textContent=msg;
 const ui=$('d16k-progress');if(ui){ui.textContent=msg;ui.hidden=false;}
};
const progress=()=>{
 let ui=$('d16k-progress');
 if(ui)return ui;
 ui=document.createElement('p');ui.id='d16k-progress';ui.hidden=true;ui.setAttribute('role','status');ui.setAttribute('aria-live','polite');
 ui.style.cssText='position:fixed;z-index:2600;bottom:max(64px,env(safe-area-inset-bottom));left:12px;right:12px;max-width:470px;margin:auto;padding:11px;background:#102c42ef;color:#ffe6b4;border:1px solid #dfba76;border-radius:12px;font:13px/1.4 system-ui;pointer-events:none;overflow-wrap:anywhere';
 document.body.append(ui);return ui;
};
function previousExists(){
 try{
  const draft=JSON.parse(localStorage.getItem(keys[0])||'null');
  const room=JSON.parse(localStorage.getItem(keys[1])||'null');
  return !!(draft?.strokes?.length||room?.objects?.length||localStorage.getItem('astral.animation.scene.d05a.v1')||window.AstralAnimator?.scene?.()?.entries?.length);
 }catch(_){return true;}
}
function backup(){
 const snapshot={schema:KEY,date:Date.now(),items:{}};
 for(const key of keys)snapshot.items[key]=localStorage.getItem(key);
 localStorage.setItem(BACKUP,JSON.stringify(snapshot));
 return snapshot;
}
function restore(){
 let snapshot;try{snapshot=JSON.parse(localStorage.getItem(BACKUP)||'null')}catch(_){}
 if(snapshot?.schema!==KEY||!snapshot.items)return false;
 if(!confirm(tr('Palautetaanko edellinen 3D-projekti? Nykyinen työ korvataan.','Restore the previous 3D project? This replaces current work.')))return false;
 const current={};
 for(const key of keys)current[key]=localStorage.getItem(key);
 try{
  for(const key of keys){
   const value=snapshot.items[key];
   if(typeof value==='string')localStorage.setItem(key,value);
   else localStorage.removeItem(key);
  }
  sessionStorage.removeItem(PENDING);
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
  localStorage.removeItem(BACKUP);
 }catch(error){
  for(const key of keys){
   try{if(current[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,current[key]);}catch(_){}
  }
  say(tr('Palautus epäonnistui, nykyinen työ säilyy.','Restore failed; current work remains.'));
  return false;
 }
 location.assign(location.pathname+'?view=3d');
 return true;
}
function startNew(){
 if(running)return false;
 if(previousExists()&&!confirm(tr('Tallennetaanko nykyinen 3D-työ palautettavaksi ja aloitetaanko uusi Taikurin talo?','Save the current 3D work for recovery and start a new Wizard house?')))return false;
 const old={};
 for(const key of keys)old[key]=localStorage.getItem(key);
 try{
  backup();
  localStorage.setItem(keys[0],JSON.stringify({version:1,planes:[{id:1,yaw:-.20,pitch:-.14}],strokes:[]}));
  for(const key of keys.slice(1))localStorage.removeItem(key);
  // Prevent default city from occupying the dedicated wizard-house workspace.
  localStorage.setItem('astral.d16c.initial-city-once.v1','loaded');
  sessionStorage.setItem(PENDING,'start');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
 }catch(error){
  for(const key of keys){
   try{if(old[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,old[key]);}catch(_){}
  }
  say(tr('Uuden projektin tallennus ei onnistunut. Aiempi 3D-työ säilyy.','Unable to save new project. Previous 3D work remains.'));
  return false;
 }
 location.assign(location.pathname+'?view=3d');
 return true;
}
function piece(name,pts,color){
 return {name,shape:'line',points:pts,edges:pts.slice(1).map((_,i)=>[i,i+1]),color};
}
function exteriorParts(){
 const out=[];
 const x=2.29,z=1.54,b=-1.26,t=1.10;
 const corners=[[-x,-z],[x,-z],[x,z],[-x,z]];
 for(let i=0;i<4;i++){
  const p=corners[i],q=corners[(i+1)%4];
  out.push(piece(tr('Perustus · ','Foundation · ')+(i+1),[[p[0],b,p[1]],[q[0],b,q[1]]],'#bd9b70'));
  out.push(piece(tr('Yläreuna · ','Upper edge · ')+(i+1),[[p[0],t,p[1]],[q[0],t,q[1]]],'#9dbfd0'));
  out.push(piece(tr('Kulmapilari · ','Corner post · ')+(i+1),[[p[0],b,p[1]],[p[0],t,p[1]]],'#9dbfd0'));
 }
 // D16M elevator reservation: keep the shaft centered and unobstructed.
 // The D16M shaft is 0.78 × 0.82 units; the 0.98 × 1.02 opening
 // leaves a small installation/clearance margin on every side.
 const liftHalfX=.49,liftHalfZ=.51;
 const floorLevels=[-.79,0,.79];
 for(const y of floorLevels){
  out.push(piece(tr('Kerrostaso · ','Floor outline · ')+y,
   [[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z],[-x,y,-z]],'#8bbbc4'));
  out.push(piece(tr('Hissikuilun vapaa aukko · ','Clear elevator-shaft opening · ')+y,
   [[-liftHalfX,y,-liftHalfZ],[liftHalfX,y,-liftHalfZ],[liftHalfX,y,liftHalfZ],
    [-liftHalfX,y,liftHalfZ],[-liftHalfX,y,-liftHalfZ]],'#e4c78e'));
  out.push(piece(tr('Hissin kerroskynnys · ','Elevator landing threshold · ')+y,
   [[-liftHalfX,y,liftHalfZ],[liftHalfX,y,liftHalfZ]],'#f0cf83'));
 }
 // Reinforced foundation tie-beam ring around the elevator pit. The pit
 // stays below the cellar landing and does not cross the moving cabin path.
 const pitY=-1.10;
 out.push(piece(tr('Hissikuilun perustusrengas','Elevator pit foundation ring'),
  [[-liftHalfX,pitY,-liftHalfZ],[liftHalfX,pitY,-liftHalfZ],
   [liftHalfX,pitY,liftHalfZ],[-liftHalfX,pitY,liftHalfZ],[-liftHalfX,pitY,-liftHalfZ]],'#bd9b70'));
 for(const zSide of [-1,1]){
  out.push(piece(tr('Perustuksen sidospalkki · ','Foundation tie beam · ')+zSide,
   [[-x,pitY,zSide*(liftHalfZ+.12)],[-liftHalfX,pitY,zSide*(liftHalfZ+.12)]], '#bd9b70'));
  out.push(piece(tr('Perustuksen sidospalkki · ','Foundation tie beam · ')+zSide+'B',
   [[liftHalfX,pitY,zSide*(liftHalfZ+.12)],[x,pitY,zSide*(liftHalfZ+.12)]], '#bd9b70'));
 }
 // Structural drawing translated into native XYZ members: guide rails,
 // landing-door frames, floor ring beams and the overhead support.
 const shaftHalfX=.39,shaftHalfZ=.41,doorTop=.57;
 for(const xSide of [-1,1]){
  const railX=xSide*(shaftHalfX-.065);
  out.push(piece(tr('Hissin ohjainkisko · ','Elevator guide rail · ')+xSide,
   [[railX,-1.13,-shaftHalfZ+.06],[railX,1.12,-shaftHalfZ+.06]],'#7896a8'));
  out.push(piece(tr('Kuilun sivutuki · ','Shaft side support · ')+xSide,
   [[xSide*(liftHalfX+.04),-.79,-shaftHalfZ],[xSide*(liftHalfX+.04),.79,-shaftHalfZ]],'#91aab5'));
 }
 for(const y of floorLevels){
  // The upper landing sits directly below the roof/eaves; its frame is shortened
  // to the available headroom. Door faces the cabin's +Z entrance.
  const landingDoorHeight=y>.5?.30:doorTop;
  const doorZ=liftHalfZ;
  out.push(piece(tr('Hissin ovipieli · ','Landing-door jamb · ')+y+' A',
   [[-.31,y,doorZ],[-.31,y+landingDoorHeight,doorZ]],'#d6bd8b'));
  out.push(piece(tr('Hissin ovipieli · ','Landing-door jamb · ')+y+' B',
   [[.31,y,doorZ],[.31,y+landingDoorHeight,doorZ]],'#d6bd8b'));
  out.push(piece(tr('Hissin oven yläpalkki · ','Landing-door lintel · ')+y,
   [[-.31,y+landingDoorHeight,doorZ],[.31,y+landingDoorHeight,doorZ]],'#d6bd8b'));
  // Reinforced floor ring beams flank the opening instead of crossing it.
  for(const zSide of [-1,1]){
   out.push(piece(tr('Kerrosaukon reunapalkki · ','Floor-opening edge beam · ')+y+' '+zSide,
    [[-x,y,zSide*(liftHalfZ+.12)],[-liftHalfX-.06,y,zSide*(liftHalfZ+.12)]], '#bd9b70'));
   out.push(piece(tr('Kerrosaukon reunapalkki · ','Floor-opening edge beam · ')+y+' '+zSide+'B',
    [[liftHalfX+.06,y,zSide*(liftHalfZ+.12)],[x,y,zSide*(liftHalfZ+.12)]], '#bd9b70'));
  }
 }
 out.push(piece(tr('Hissikuilun yläpuolinen tukipalkki','Elevator overhead support beam'),
  [[-liftHalfX-.08,1.02,-liftHalfZ-.08],[liftHalfX+.08,1.02,-liftHalfZ-.08],
   [liftHalfX+.08,1.02,liftHalfZ+.08],[-liftHalfX-.08,1.02,liftHalfZ+.08],
   [-liftHalfX-.08,1.02,-liftHalfZ-.08]],'#bd9b70'));
 out.push(piece(tr('Hissikuopan pohjalaatta','Elevator pit base slab'),
  [[-liftHalfX-.08,-1.13,-liftHalfZ-.08],[liftHalfX+.08,-1.13,-liftHalfZ-.08],
   [liftHalfX+.08,-1.13,liftHalfZ+.08],[-liftHalfX-.08,-1.13,liftHalfZ+.08],
   [-liftHalfX-.08,-1.13,-liftHalfZ-.08]],'#a88d70'));
 for(const y of [-.13,.73])for(const wall of [-1,1])out.push(piece(tr('Ikkuna · ','Window · ')+y+' '+wall,
  [[wall*.9-.20,y-.18,z+.012],[wall*.9+.20,y-.18,z+.012],[wall*.9+.20,y+.18,z+.012],[wall*.9-.20,y+.18,z+.012],[wall*.9-.20,y-.18,z+.012]],'#e2c782'));
 out.push(piece(tr('Ulko-ovi','Exterior door'),[[-.30,-.13,z+.019],[-.30,.50,z+.019],[.30,.50,z+.019],[.30,-.13,z+.019]],'#dfbd83'));
 return out;
}
function roofParts(){
 const x=2.35,z=1.60,eave=1.12,ridge=1.61;
 const out=[];
 for(const zSide of [-z,z]){
  out.push(piece(tr('Kattolape · ','Roof pitch · ')+(zSide<0?'A':'B'),
   [[-x,eave,zSide],[-x,ridge,0],[x,ridge,0],[x,eave,zSide]],'#c78c5f'));
 }
 for(const xSide of [-x,x]){
  out.push(piece(tr('Pääty · ','Gable · ')+xSide,
   [[xSide,eave,-z],[xSide,ridge,0],[xSide,eave,z]],'#b87959'));
 }
 out.push(piece(tr('Harjapuu','Roof ridge'),[[-x,ridge,0],[x,ridge,0]],'#e1bd81'));
 return out;
}
function addStructure(){
 const B=window.AstralAnimationBridge;
 if(!B?.insertCharacter)return{ok:false,reason:'native-xyz'};
 let saved;try{saved=JSON.parse(localStorage.getItem(META)||'null')}catch(_){}
 const stored=Array.isArray(saved?.groups)?saved.groups.slice():[];
 const groups=[['walls',exteriorParts(),tr('Taikurin talo · runko','Wizard house · structure')],
  ['roof',roofParts(),tr('Taikurin talo · katto','Wizard house · roof')]];
 let created=0,errors=[];
 for(const [key,parts,label] of groups){
  if(stored.some(g=>g.key===key&&B.resolve?.(g.id)))continue;
  const result=B.insertCharacter(parts,label);
  if(result?.id){stored.push({key,id:result.id});created++;}
  else errors.push(key+':'+tr('XYZ-osien tilaraja','3D capacity'));
 }
 try{localStorage.setItem(META,JSON.stringify({version:'D16K',groups:stored,updated:Date.now()}));}catch(_){}
 return{ok:!errors.length,created,errors,groups:stored.length};
}
async function placeFurniture(){
 const H=window.AstralHouseObjectsD16B,A=window.AstralHouseAttachmentsD16C;
 if(!H?.insert||!A?.attach)return{ok:false,reason:'missing-anchors'};
 const items=[
  ['fridge','kitchen','lattia'],['sink','kitchen','seinä'],
  ['heater','sauna','lattia'],['benches','sauna','seinä']
 ];
 const errs=[];let added=0,linked=0;
 for(const [type,roomType,side] of items){
  const room=records().find(r=>r.category==='rooms'&&r.type===roomType);
  if(!room){errs.push(type+':missing-room');continue;}
  const already=records().find(r=>r.category==='equipment'&&r.type===type);
  if(already){
   if(A.links?.().some(x=>x.child===already.actorId&&x.parent===room.actorId))continue;
   // Respect independent existing furniture; don't move it automatically.
   continue;
  }
  const result=H.insert(type,'workspace');
  if(!result?.ok){errs.push(type+':'+result?.reason);continue;}
  added++;
  const anchor=A.attach(result.record.actorId,room.actorId,side);
  if(anchor?.ok)linked++;else errs.push(type+':'+(anchor?.reason||'anchor'));
  await new Promise(r=>requestAnimationFrame(r));
 }
 window.AstralRoomFollowD16I?.refresh?.();
 return{ok:!errs.length,added,linked,errors:errs};
}
async function complete(){
 if(running)return{ok:false,reason:'busy'};
 if(!active())return{ok:false,reason:'open-3d-first'};
 if(!window.AstralHouseFloorsD16J?.build)return{ok:false,reason:'D16J-unavailable'};
 running=true;say(tr('Rakennetaan Taikurin talon muokattavia kerroksia…','Building editable Wizard-house floors…'));
 try{
  const floors=await window.AstralHouseFloorsD16J.build();
  if(records().filter(r=>r.category==='rooms').length<17){
   const note=tr('Kaikkia 17 huonetta ei saatu lisättyä. Työ säilyy muokattavana.','Not all 17 rooms could be added. Existing work remains editable.');
   last={ok:false,floors,reason:note};say(note);return last;
  }
  say(tr('Lisätään talon ulkokuori ja katto…','Adding native house walls and roof…'));
  const structure=addStructure();
  say(tr('Kiinnitetään jääkaappi, lavuaari, kiuas ja lauteet…','Attaching fridge, sink, heater and benches…'));
  const equipment=await placeFurniture();
  say(tr('Asennetaan sähköt, käyttövesi, viemärit ja kuivatus…','Installing power, water, drains and site drainage…'));
  const services=window.AstralHouseServicesD16V?.insert?.()||{ok:false,reason:'D16V-unavailable'};
  // Leave the whole house in the same native free-3D camera used by the reactor.
  // Do not introduce a second renderer or a separate navigation system.
  window.AstralViewModesD14A?.setMode?.('free');
  window.AstralCameraControlsD08e?.enable?.(true);
  last={ok:!!(floors?.ok&&structure?.ok&&equipment?.ok&&services?.ok),floors,structure,equipment,services,at:Date.now()};
  try{localStorage.setItem(KEY,JSON.stringify({version:'D16K',at:last.at,rooms:17,structure:structure.groups,attached:equipment.linked}));}catch(_){}
  const msg=last.ok?tr('Taikurin talo valmis muokattavaksi: 17 huonetta, kaksi portaikkoa, ulkokuori, kalusteet ja talotekniikan 3D-reitit.','Wizard house ready for editing: 17 rooms, 2 stairs, exterior, furniture and 3D service routes.'):
    tr('Taikurin talo lisättiin osittain. Tarkista huoneiden ja kiinnitysten tila.','The Wizard house was partially added. Check rooms and attachments.');
  say(msg);return last;
 }catch(e){
  last={ok:false,reason:String(e?.message||e),at:Date.now()};say(tr('Rakentaminen keskeytyi: ','Build interrupted: ')+last.reason);return last;
 }finally{running=false;}
}
function wait3D(cb){
 if(active()){cb();return;}
 let tries=0;
 const check=()=>{
  if(active()){cb();return;}
  if(tries++>=75){say(tr('Avaa 3D-tila jatkaaksesi Taikurin taloa.','Open 3D mode to continue the Wizard house.'));return;}
  const toggle=$('board-3d-toggle');
  if(toggle&&tries===1)toggle.click();
  setTimeout(check,350);
 };
 check();
}
function continueCurrent(){
 const panel=$('k04h-panel');
 if(panel)panel.hidden=true;
 $('k04h-toggle')?.setAttribute('aria-expanded','false');
 wait3D(()=>{
  const original=$('astral-d16b-launch');
  if(original?.onclick)original.onclick();
  else say(tr('Avaa Huoneet 3D-näkymästä.','Open Rooms from the 3D workspace.'));
 });
}
function insertCard(){
 if(installed)return true;
 const panel=$('k04h-panel'),base=$('k04h-model');
 if(!panel||!base)return false;
 const style=document.createElement('style');style.id='d16k-style';
 style.textContent=[
 '#d16k-card{border:1px solid #c3a46a;background:#193a50;border-radius:10px;padding:10px;margin:10px 0;color:#fff0c9;box-sizing:border-box}',
 '#d16k-card p{font:12px/1.45 system-ui;color:#d9e5eb}',
 '#d16k-card>button{min-height:42px!important;margin:4px 5px 4px 0!important;max-width:100%!important;white-space:normal!important}',
 '#d16k-note{color:#edcc91!important;overflow-wrap:anywhere}',
 '#d16k-progress[hidden]{display:none!important}'
 ].join('');
 document.head.append(style);
 const card=document.createElement('section');card.id='d16k-card';
 const title=document.createElement('strong');title.textContent=tr('🏠 Taikurin talo','🏠 Wizard house');
 const desc=document.createElement('p');desc.textContent=tr('3 kerrosta · 17 muokattavaa XYZ-huonetta · portaat ja hissiperustus · ulkokuori ja katto · kalusteet · sähköt, käyttövesi, jätevesi, sadevedet ja salaojat erillisinä 3D-reitteinä. Viemärien vietot tarkistetaan.',
 '3 levels · 17 editable XYZ rooms · stairs · elevator shaft supports, guide rails, landing frames, overhead beam, floor-opening edge beams and pit foundation · native walls, roof and furniture. Uses Astral-native tools.');
 const start=document.createElement('button');start.id='d16k-start';start.type='button';start.textContent=tr('Aloita uutena 3D-projektina','Start new 3D project');start.onclick=startNew;
 const keep=document.createElement('button');keep.id='d16k-continue';keep.type='button';keep.textContent=tr('Jatka nykyistä taloa','Continue current house');keep.onclick=continueCurrent;
 const finish=document.createElement('button');finish.id='d16k-complete';finish.type='button';finish.textContent=tr('Täydennä talomallia','Complete house model');
 finish.onclick=()=>wait3D(()=>{const lift=window.AstralWizardHouseLiftD16N;if(lift?.build)lift.build();else complete();});
 const restoreButton=document.createElement('button');restoreButton.id='d16k-restore';restoreButton.type='button';restoreButton.textContent=tr('Palauta aiempi 3D-työ','Restore previous 3D work');restoreButton.onclick=restore;
 restoreButton.hidden=!localStorage.getItem(BACKUP);
 const note=document.createElement('p');note.id='d16k-note';note.setAttribute('role','status');note.textContent=tr('Uuden projektin aloittaminen pyytää tallentamaan nykyisen 3D-työn.','Starting a new project saves the previous 3D work.');
 card.append(title,desc,start,keep,finish,restoreButton,note);
 base.insertAdjacentElement('afterend',card);
 installed=true;return true;
}
function boot(){
 insertCard();
 if(sessionStorage.getItem(PENDING)==='start'){
  sessionStorage.removeItem(PENDING);
  progress();
  wait3D(()=>{complete();});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralWizardStarterD16K=Object.freeze({version:'D16K',startNew,continueCurrent,complete,restore,
 status:()=>({installed,running,last,rooms:records().filter(x=>x.category==='rooms').length,
  furniture:records().filter(x=>x.category==='equipment').length,recoverable:!!localStorage.getItem(BACKUP)})});
})();