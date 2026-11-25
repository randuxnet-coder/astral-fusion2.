/* ASTRAL D16L.1 — Taikurin apulainen, muokattava XYZ-ihmishahmo.
 * Käsien 10 sormea sisältävät yhteensä 28 erillistä falangia.
 * Silmät ja suu muuttavat alkuperäisiä XYZ-pisteitä saman WebGL-kankaan sisällä.
 */
(()=>{'use strict';
if(window.AstralAssistantD16L)return;
const fi=document.documentElement.lang!=='en',tr=(a,b)=>fi?a:b;
const KEY='astral.d16l.character.v1',BACKUP='astral.d16l.previous-work.v1',PENDING='astral.d16l.pending.v1';
const DRAFT='astral.3d.draft.02cl.v1';
const saveKeys=[DRAFT,'astral.house.objects.d16b.v1','astral.house.links.d16c.v1','astral.house.layout.d16j.v1','astral.animation.scene.d05a.v1','astral.d16k.structure.v1','astral.d16k.wizard.starter.v1','astral.d16c.initial-city-once.v1'];
let installed=false,building=false,last=null;
const $=id=>document.getElementById(id);
const bridge=()=>window.AstralAnimationBridge;
const active=()=>document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
const localeName=()=>tr('Taikurin apulainen','Magician assistant');
const W=2*Math.PI;
const V=(x,y,z)=>[x,y,z];
const point=(p,at,sc)=>p.map((v,i)=>+(v*sc+at[i]).toFixed(6));
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function part(name,pts,edges,color,at,sc){
 return {name,shape:'line',points:pts.map(p=>point(p,at,sc)),edges,color};
}
function poly(name,pts,color,at,sc,close=false){
 const e=pts.slice(1).map((_,i)=>[i,i+1]);if(close)e.push([pts.length-1,0]);
 return part(name,pts,e,color,at,sc);
}
function ball(name,c,r,color,at,sc,n=12){
 const pts=[],edges=[];
 for(const plane of [0,1,2]){
  const start=pts.length;
  for(let j=0;j<n;j++){
   const theta=j*W/n,u=Math.cos(theta),v=Math.sin(theta);
   const local=plane===0?[c[0]+r[0]*u,c[1]+r[1]*v,c[2]]:
    plane===1?[c[0]+r[0]*u,c[1],c[2]+r[2]*v]:
    [c[0],c[1]+r[1]*u,c[2]+r[2]*v];
   pts.push(local);
   edges.push([start+j,start+(j+1)%n]);
  }
 }
 return part(name,pts,edges,color,at,sc);
}
function tube(name,a,b,r,color,at,sc,n=7){
 const dir=norm(b.map((v,i)=>v-a[i]));
 const axis=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0];
 const right=norm(cross(dir,axis)),up=norm(cross(dir,right));
 const points=[],edges=[];
 for(let cap=0;cap<=1;cap++){
  const center=cap?b:a;
  for(let i=0;i<n;i++){
   const theta=i*W/n,c=Math.cos(theta),s=Math.sin(theta);
   points.push(center.map((v,j)=>v+r*(right[j]*c+up[j]*s)));
   edges.push([cap*n+i,cap*n+(i+1)%n]);
   if(cap)edges.push([i,n+i]);
  }
 }
 return part(name,points,edges,color,at,sc);
}
function makeParts(house=false){
 const at=house?[-.75,-.26,1.93]:[0,0,0],sc=.43;
 const p=[],put=x=>p.push(x);
 const skin='#e7bc9d',shadow='#bb897a',dress='#7456a1',dress2='#b8a5df',
  hair='#513344',hairHi='#a46d82',shoe='#332737',eyes='#ebedf8',iris='#466e84';
 // Aikuinen 3D-siluetti: erilliset valittavat rungon, asun ja hiusten osat.
 put(ball('Vartalo · D16L',[0,1.23,0],[.22,.38,.14],dress,at,sc));
 put(ball('Lantio · D16L',[0,.88,0],[.30,.19,.19],dress,at,sc));
 put(ball('Hame · D16L',[0,.73,0],[.325,.26,.215],dress2,at,sc));
 put(tube('Kaula · D16L',V(0,1.52,0),V(0,1.66,0),.083,skin,at,sc));
 put(ball('Pää · D16L',[0,1.78,.025],[.18,.235,.16],skin,at,sc));
 for(const s of [-1,1])put(ball(s<0?'Vasen korva · D16L':'Oikea korva · D16L',[s*.18,1.76,.01],[.039,.065,.036],skin,at,sc));
 // Pitkät hiukset, päälaki + useita itsenäisiä kolmiulotteisia suortuvia.
 put(ball('Hiusten yläosa · D16L',[0,1.965,-.015],[.195,.13,.17],hair,at,sc));
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const a=[s*(.12+.02*i),1.99-.03*i,-.018-.05*i];
  const b=[s*(.20+.018*i),1.56-.16*i,-.07-.025*i];
  const name=(s<0?'Vasen':'Oikea')+' hiussuortuva '+(i+1)+' · D16L';
  put(tube(name,a,b,.038-i*.005,i===1?hairHi:hair,at,sc,7));
 }
 put(tube('Hiusotsis · D16L',[-.14,1.955,.115],[.12,1.93,.14],.023,hairHi,at,sc,8));
 // Kasvot: avautuvien silmien pupillit sekä silmäluomet, suu ja huulet.
 for(const s of [-1,1]){
  const side=s<0?'Vasen':'Oikea',x=.078*s;
  put(ball(side+' silmä · D16L',[x,1.816,.174],[.053,.039,.013],eyes,at,sc));
  put(ball(side+' pupilli · D16L',[x,1.814,.187],[.019,.026,.011],iris,at,sc));
  put(poly(side+' yläluomi · D16L',[[x-.049,1.855,.184],[x,1.865,.192],[x+.049,1.855,.184]],shadow,at,sc));
  put(poly(side+' kulmakarva · D16L',[[x-.054,1.893,.177],[x,1.908,.188],[x+.048,1.893,.177]],hair,at,sc));
 }
 put(tube('Nenä · D16L',[0,1.79,.174],[0,1.753,.208],.016,shadow,at,sc,7));
 put(ball('Suu · D16L',[0,1.703,.175],[.068,.010,.010],'#8d4453',at,sc));
 put(poly('Ylähuuli · D16L',[[-.065,1.715,.180],[0,1.721,.190],[.065,1.715,.180]],'#bb6b7d',at,sc));
 put(poly('Alahuuli · D16L',[[-.063,1.690,.180],[0,1.686,.192],[.063,1.690,.180]],'#bb6b7d',at,sc));
 // Olkavarret, kyynärvarret ja kämmenet ovat itsenäisiä 3D-osia.
 for(const s of [-1,1]){
  const side=s<0?'Vasen':'Oikea';
  const shoulder=V(s*.22,1.46,0),elbow=V(s*.32,1.175,.04),wrist=V(s*.315,.99,.11);
  put(tube(side+' olkavarsi · D16L',shoulder,elbow,.075,dress,at,sc,9));
  put(tube(side+' kyynärvarsi · D16L',elbow,wrist,.056,skin,at,sc,9));
  put(ball(side+' kämmen · D16L',V(s*.318,.932,.122),[.075,.108,.038],skin,at,sc,12));
  const fingers=['etusormi','keskisormi','nimetön','pikkusormi'];
  const dx=[-.051,-.017,.019,.052],length=[.156,.169,.157,.127];
  for(let f=0;f<4;f++){
   const base=V(s*.318+dx[f],.854+(f===3?.011:0),.133);
   let last=base;
   for(let k=0;k<3;k++){
    const end=V(base[0]+s*.016*(k+1),base[1]-length[f]*(k+1)/3,base[2]+.014*(k+1));
    put(tube(side+' '+fingers[f]+' nivel '+(k+1)+' · D16L',last,end,.014-k*.002,skin,at,sc,6));
    last=end;
   }
  }
  const thumb0=V(s*.256,.964,.151),thumb1=V(s*.211,.903,.213),thumb2=V(s*.182,.868,.241);
  put(tube(side+' peukalo nivel 1 · D16L',thumb0,thumb1,.024,skin,at,sc,7));
  put(tube(side+' peukalo nivel 2 · D16L',thumb1,thumb2,.019,skin,at,sc,7));
 }
 // Säärten ja kenkien yksilölliset osat, korkokenkä ja kantakorko.
 for(const s of [-1,1]){
  const side=s<0?'Vasen':'Oikea';
  put(tube(side+' reisi · D16L',[s*.17,.83,0],[s*.15,.45,.01],.11,dress2,at,sc,10));
  put(tube(side+' sääri · D16L',[s*.15,.45,.01],[s*.15,.115,.045],.065,skin,at,sc,9));
  put(ball(side+' juhlakengän kärki · D16L',[s*.15,.085,.128],[.105,.054,.20],shoe,at,sc,12));
  put(tube(side+' kengän korko · D16L',[s*.15,.08,-.03],[s*.15,.02,-.03],.025,shoe,at,sc,7));
 }
 return p;
}
function assistantEntities(){
 const b=bridge();
 return (b?.entities?.()||[]).filter(x=>x?.name==='Taikurin apulainen'||x?.name==='Magician assistant');
}
function findTarget(){
 const sel=$('d16l-target');
 const id=sel?.value;
 const all=assistantEntities();
 return all.find(x=>x.id===id)||all.at(-1)||null;
}
function status(){return{installed,building,last,models:assistantEntities().map(e=>({id:e.id,parts:e.count})),recoverable:!!localStorage.getItem(BACKUP)}}
function refresh(){
 const el=$('d16l-target'),actors=assistantEntities();
 if(el){
  const old=el.value;el.replaceChildren();
  actors.forEach((a,i)=>{const option=document.createElement('option');option.value=a.id;
    option.textContent=localeName()+' '+(i+1);el.append(option)});
  el.value=actors.some(x=>x.id===old)?old:(actors.at(-1)?.id||'');
 }
 const note=$('d16l-count');if(note)note.textContent=actors.length?tr('Hahmoja: ','Characters: ')+actors.length:tr('Hahmoa ei vielä lisätty','Character not yet added');
 return actors.length;
}
function inform(text){
 for(const key of ['d16l-status','d16l-floating-status']){
  const el=$(key);if(el)el.textContent=text;
 }
}
function addAssistant(atHouse=false){
 if(building||!active())return{ok:false,reason:'open-3d'};
 const B=bridge(),room=window.AstralWizardStarterD16K?.status?.()?.rooms>0||window.AstralHouseObjectsD16B?.records?.()?.some(r=>r.category==='rooms');
 if(!B?.insertCharacter)return{ok:false,reason:'native-geometry'};
 building=true;
 try{
  const parts=makeParts(!!atHouse&&!!room);
  if(parts.length>100)throw Error('too-many-parts');
  const actor=B.insertCharacter(parts,'Taikurin apulainen');
  if(!actor?.id){inform(tr('3D-työpöydän osaraja täyttyi. Aiempaa työtä ei muutettu.','3D part limit reached. Existing work unchanged.'));return{ok:false,reason:'capacity',parts:parts.length};}
  last={ok:true,id:actor.id,parts:parts.length,fingers:10,phalanges:28,house:!!atHouse&&!!room,at:Date.now()};
  try{localStorage.setItem(KEY,JSON.stringify(last))}catch(_){}
  refresh();B.selectActor?.(actor.id);
  inform(tr('Taikurin apulainen lisätty: 5 sormea/käsi, 28 nivelsegmenttiä, hiukset ja kasvot.','Magician assistant added: 5 fingers per hand, 28 finger segments, hair and face.'));
  return last;
 }catch(e){last={ok:false,reason:String(e?.message||e)};inform(last.reason);return last}
 finally{building=false;}
}
function face(next){
 const target=findTarget(),B=bridge();
 if(!target)return{ok:false,reason:'no-character'};
 const r=B?.d16lFace?.(target.id,next);
 if(r?.ok){inform(tr('Kasvojen geometria päivitetty.','Face geometry updated.'));refresh();}
 else inform(tr('Kasvojen muokkaus epäonnistui.','Unable to update face geometry.'));
 return r||{ok:false,reason:'native-morph-unavailable'};
}
function previousExists(){
 try{const draft=JSON.parse(localStorage.getItem(DRAFT)||'null');return !!draft?.strokes?.length}catch(_){return true}
}
function startNew(){
 if(building)return false;
 if(previousExists()&&!confirm(tr('Tallennetaanko nykyinen 3D-työ ja avataanko Taikurin apulainen omalle puhtaalle työpöydälle?','Save the current 3D work and open the assistant on a clean workspace?')))return false;
 const snap={version:'D16L',created:Date.now(),items:{}};
 for(const key of saveKeys)snap.items[key]=localStorage.getItem(key);
 const prev=localStorage.getItem(BACKUP);
 try{
  localStorage.setItem(BACKUP,JSON.stringify(snap));
  localStorage.setItem(DRAFT,JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[]}));
  for(const key of saveKeys.filter(x=>x!==DRAFT))localStorage.removeItem(key);
  localStorage.setItem('astral.d16c.initial-city-once.v1','loaded');
  sessionStorage.setItem(PENDING,'1');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
 }catch(error){
  for(const key of saveKeys){const before=snap.items[key];try{if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before)}catch(_){}}
  try{if(prev===null)localStorage.removeItem(BACKUP);else localStorage.setItem(BACKUP,prev)}catch(_){}
  inform(tr('Tallennus epäonnistui, vanha työ säilyi.','Save failed; existing work preserved.'));return false;
 }
 location.assign(location.pathname+'?view=3d');return true;
}
function restorePrevious(){
 const raw=localStorage.getItem(BACKUP);if(!raw)return false;
 let snap;try{snap=JSON.parse(raw)}catch(_){}
 if(snap?.version!=='D16L'||!snap.items)return false;
 if(!confirm(tr('Palautetaanko edellinen 3D-projekti? Nykyinen korvataan.','Restore the previous 3D project? Current work is replaced.')))return false;
 const now={};for(const k of saveKeys)now[k]=localStorage.getItem(k);
 try{
  for(const k of saveKeys){const val=snap.items[k];if(val===null)localStorage.removeItem(k);else localStorage.setItem(k,val)}
  localStorage.removeItem(BACKUP);
  sessionStorage.removeItem(PENDING);
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
 }catch(e){
  for(const k of saveKeys){try{if(now[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,now[k])}catch(_){}}
  return false;
 }
 location.assign(location.pathname+'?view=3d');return true;
}
function ensure3D(cb){
 if(active())return cb();
 let count=0;
 const check=()=>{
  if(active())return cb();
  if(count++>=38){inform(tr('Avaa 3D-tila, jotta malli voidaan lisätä.','Open 3D mode to add the model.'));return;}
  if(count===1)$('board-3d-toggle')?.click();
  setTimeout(check,200);
 };
 check();
}
function install(){
 if(installed)return true;
 const mall=$('k04h-panel'),ref=$('d16k-card'),model=$('k04h-model');
 if(!mall||!model)return false;
 const css=document.createElement('style');css.id='d16l-style';
 css.textContent='#d16l-card{border:1px solid #c1a472;background:#17384b;border-radius:10px;color:#f8eac8;margin:10px 0;padding:10px;box-sizing:border-box}#d16l-card>p{font:12px/1.5 system-ui;color:#d9e3e9}#d16l-card>button{min-height:42px!important;margin:3px!important;max-width:100%!important;white-space:normal!important}#d16l-card strong{font-size:14px}#d16l-card select{max-width:100%;min-height:42px;color:#132d41;background:#f8eedb;padding:7px;border-radius:6px}#d16l-face{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}#d16l-face button{flex:1 0 42%;min-height:42px!important;margin:0!important;font-size:12px!important}#d16l-menu-panel{padding:8px;border:1px solid #bb9e6b;border-radius:8px;background:#19384c;grid-column:1/-1;color:#fff0d0}#d16l-menu-panel[hidden]{display:none!important}#d16l-menu-panel button{min-height:42px;margin:3px;border-radius:6px}#d16l-status,#d16l-floating-status{font:12px/1.5 system-ui;overflow-wrap:anywhere}';
 document.head.append(css);
 const card=document.createElement('section');card.id='d16l-card';
 const head=document.createElement('strong');head.textContent=tr('👩 Taikurin apulainen · 3D','👩 Magician assistant · 3D');
 const desc=document.createElement('p');desc.textContent=tr('Naisellinen, pitkähiuksinen, muokattava XYZ-hahmo. Viisi sormea molemmissa käsissä (28 erillistä nivelsegmenttiä), juhlakengät sekä aukeavat/sulkeutuvat silmät ja suu.',
 'Editable feminine 3D character with long hair, five fingers on each hand (28 separate finger segments), dress shoes, blinking eyes and opening mouth.');
 const start=document.createElement('button');start.type='button';start.id='d16l-new';start.textContent=tr('Aloita uutena hahmona','Start new character');start.onclick=startNew;
 const add=document.createElement('button');add.type='button';add.id='d16l-add';add.textContent=tr('Lisää nykyiseen 3D-tilaan','Add to current 3D scene');add.onclick=()=>ensure3D(()=>addAssistant(false));
 const restore=document.createElement('button');restore.type='button';restore.id='d16l-restore';restore.textContent=tr('Palauta edellinen 3D-työ','Restore previous 3D work');restore.hidden=!localStorage.getItem(BACKUP);restore.onclick=restorePrevious;
 const count=document.createElement('p');count.id='d16l-count';const status=document.createElement('p');status.id='d16l-status';
 card.append(head,desc,start,add,restore,count,status);
 (ref||model).insertAdjacentElement('afterend',card);
 const houseButton=document.createElement('button');houseButton.id='d16l-house';houseButton.type='button';
 houseButton.textContent=tr('👩 Lisää taikurin apulainen taloon','👩 Add assistant to Wizard house');
 houseButton.onclick=()=>ensure3D(()=>addAssistant(true));
 ref?.append(houseButton);
 const tray=$('astral-d16h-menu');
 if(tray){
  const tool=document.createElement('button');tool.id='d16l-tool';tool.type='button';
  tool.textContent=tr('👩 Apulainen · kasvot','👩 Assistant · face');
  const panel=document.createElement('section');panel.id='d16l-menu-panel';panel.hidden=true;
  const choose=document.createElement('select');choose.id='d16l-target';choose.setAttribute('aria-label',tr('Valitse apulainen','Choose assistant'));
  const buttons=document.createElement('div');buttons.id='d16l-face';
  for(const [id,label,props] of [
    ['eyes-close',tr('Sulje silmät','Close eyes'),{eyesOpen:false}],
    ['eyes-open',tr('Avaa silmät','Open eyes'),{eyesOpen:true}],
    ['mouth-open',tr('Avaa suu','Open mouth'),{mouthOpen:true}],
    ['mouth-close',tr('Sulje suu','Close mouth'),{mouthOpen:false}]
  ]){
   const button=document.createElement('button');button.type='button';button.id='d16l-'+id;
   button.textContent=label;button.onclick=()=>face(props);buttons.append(button);
  }
  const status2=document.createElement('p');status2.id='d16l-floating-status';panel.append(choose,buttons,status2);
  tool.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)refresh();};
  tray.append(tool,panel);
 }
 installed=true;refresh();return true;
}
function boot(){
 install();
 if(sessionStorage.getItem(PENDING)==='1'){
  sessionStorage.removeItem(PENDING);
  ensure3D(()=>addAssistant(false));
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralAssistantD16L=Object.freeze({version:'D16L.1',makeParts,addAssistant,face,startNew,restorePrevious,install,refresh,status});
})();