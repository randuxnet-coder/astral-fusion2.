/* Astral K04k · Katso 3D-kissa Astralin omassa XYZ-mallikirjastossa. */
(()=>{'use strict';
 if(window.AstralK04Cat)return;
 const DRAFT='astral.3d.draft.02cl.v1';
 const BACKUP='astral.k04cat.preimport.v1';
 const REOPEN='astral.k04h.open3d.once';
 const MODEL='./astral-kissa-3d.json';
 const en=document.documentElement.lang==='en';
 const tr=(fi,eng)=>en?eng:fi;
 let card,notice,loadButton,rigButton,restoreButton;
 function say(message){if(notice)notice.textContent=message;}
 function validModel(data){
  if(data?.format!=='ASTRAL_3D_DRAWING'||data?.version!==1||!Array.isArray(data.planes)||!Array.isArray(data.strokes)||data.strokes.length!==23)return false;
  const ids=new Set(data.planes.filter(p=>Number.isSafeInteger(p.id)&&p.id>0&&Number.isFinite(p.yaw)&&Number.isFinite(p.pitch)).map(p=>p.id));
  if(!ids.size)return false;
  let edges=0;
  for(const s of data.strokes){
   if(!ids.has(s.plane)||!Array.isArray(s.points)||s.points.length<2||s.points.length>=3200||!Array.isArray(s.edges))return false;
   if(!s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<100)))return false;
   if(!s.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(i=>Number.isSafeInteger(i)&&i>=0&&i<s.points.length)))return false;
   edges+=s.edges.length;
  }
  return edges===561;
 }
 function emptyDraft(){return {version:1,planes:[{id:1,yaw:-.12,pitch:-.16}],strokes:[]};}
 function reopen(){try{sessionStorage.setItem(REOPEN,'1')}catch(_){}location.reload();}
 async function start(rig=false){
  loadButton.disabled=rigButton.disabled=true;say(tr('Ladataan 3D-geometriaa…','Loading 3D geometry…'));
  try{
   const response=await fetch(MODEL,{cache:'no-store'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();
   if(!validModel(data))throw Error('invalid XYZ model');
   if(rig)for(const part of data.strokes){part.catRig=1;part.skin=window.AstralSkin.fit(part,'solid');}
   const raw=localStorage.getItem(DRAFT);
   let previous=emptyDraft();
   if(raw!==null){try{const parsed=JSON.parse(raw);if(parsed?.version===1&&Array.isArray(parsed.planes)&&Array.isArray(parsed.strokes))previous=parsed;
    else throw Error('unknown local draft format');}catch(_){throw Error('Cannot safely back up current draft');}}
   if(previous.strokes.length&& !confirm(tr('Tallennetaanko nykyinen 3D-luonnos palautettavaksi ja avataanko 3D-kissa?','Save current 3D draft for restoration and open the 3D cat?'))){say(tr('Nykyinen luonnos säilytettiin.','Current draft was preserved.'));return;}
   const oldBackup=localStorage.getItem(BACKUP);
   try{
    localStorage.setItem(BACKUP,JSON.stringify(previous));
    localStorage.setItem(DRAFT,JSON.stringify({version:1,planes:data.planes,strokes:data.strokes}));
   }catch(e){
    try{if(raw===null)localStorage.removeItem(DRAFT);else localStorage.setItem(DRAFT,raw);
      if(oldBackup===null)localStorage.removeItem(BACKUP);else localStorage.setItem(BACKUP,oldBackup);}catch(_){}
    throw e;
   }
   reopen();
  }catch(e){say(tr('Mallin avaus epäonnistui, nykyinen luonnos säilyy.','Could not open the model; your current drawing is preserved.')+' ('+e.message+')');}
  finally{loadButton.disabled=rigButton.disabled=false;}
 }
 function restore(){
  const raw=localStorage.getItem(BACKUP);
  if(raw===null)return;
  let previous;try{previous=JSON.parse(raw)}catch(_){say(tr('Palautusdata on virheellinen.','Restore data is invalid.'));return;}
  if(previous?.version!==1||!Array.isArray(previous.planes)||!Array.isArray(previous.strokes)){say(tr('Palautusdata on virheellinen.','Restore data is invalid.'));return;}
  if(!confirm(tr('Palautetaanko ennen kissaa tallennettu 3D-luonnos?','Restore the 3D draft saved before the cat?')))return;
  try{localStorage.setItem(DRAFT,raw);localStorage.removeItem(BACKUP);}catch(_){say(tr('Palautus epäonnistui.','Restore failed.'));return;}
  reopen();
 }
 function install(){
  if(document.getElementById('k04cat-model'))return true;
  const panel=document.getElementById('k04h-panel');if(!panel)return false;
  card=document.createElement('section');card.id='k04cat-model';
  const name=document.createElement('strong');name.textContent=tr('Kissa · 3D','Cat · 3D');
  const desc=document.createElement('p');desc.textContent=tr('23 aitoa XYZ-osaa · 561 särmää · magneettiankkurit ja 2D-projektio samalla geometrialla.','23 native XYZ objects · 561 edges · magnetic anchors and a 2D projection of the same geometry.');
  const actions=document.createElement('div');actions.className='k04cat-actions';
  loadButton=document.createElement('button');loadButton.type='button';loadButton.id='k04cat-start';loadButton.textContent=tr('Avaa 3D-kissa','Open 3D cat');loadButton.addEventListener('click',()=>start());
  rigButton=document.createElement('button');rigButton.type='button';rigButton.id='cat-rig-start';rigButton.textContent=tr('Avaa sätkykissa','Open puppet cat');rigButton.onclick=()=>start(true);
  restoreButton=document.createElement('button');restoreButton.type='button';restoreButton.id='k04cat-restore';restoreButton.textContent=tr('Palauta ennen kissaa','Restore before cat');restoreButton.addEventListener('click',restore);
  const download=document.createElement('a');download.href=MODEL;download.download='astral-kissa-3d.json';download.textContent=tr('Lataa XYZ-malli (JSON)','Download XYZ model (JSON)');
  notice=document.createElement('p');notice.id='k04cat-notice';notice.setAttribute('role','status');notice.textContent=tr('Avaaminen ei muuta Muistitaulun arkistoa.','Opening does not alter the Memory archive.');
  actions.append(rigButton,loadButton,restoreButton);card.append(name,desc,actions,download,notice);
  const target=panel.querySelector('#k04h-restore');if(target)panel.insertBefore(card,target);else panel.append(card);
  restoreButton.hidden=localStorage.getItem(BACKUP)===null;
  const toggle=document.getElementById('k04h-toggle');
  if(toggle)toggle.addEventListener('click',()=>{restoreButton.hidden=localStorage.getItem(BACKUP)===null});
  return true;
 }
 let count=0;const timer=setInterval(()=>{if(install()||++count>60)clearInterval(timer)},150);install();
 window.AstralK04Cat=Object.freeze({version:'K04k',ready:()=>!!document.getElementById('k04cat-start'),modelPath:MODEL});
})();
/* K053A – Astral's shared editable XYZ model/material library, integrated into
   the existing Models panel. Local-only; does not touch Memory archive. */
;(()=>{'use strict';
 if(window.AstralK053Library)return;
 const DRAFT='astral.3d.draft.02cl.v1';
 const POSE='astral.k04o.pose.v1';
 const BACKUP='astral.k053.library.before-change.v1';
 const SAVED='astral.k053.library.saved.v1';
 const REOPEN='astral.k04h.open3d.once';
 const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
 const label={cube:tr('Kuutio','Cube'),sphere:tr('Pallo','Sphere'),
  cylinder:tr('Sylinteri','Cylinder'),cone:tr('Kartio','Cone'),
  torus:tr('Torus','Torus')};
 const types=Object.keys(label), clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 let status=null,ownList=null,restoreButton=null;
 const say=msg=>{if(status)status.textContent=msg};
 const round=v=>Math.round(v*1e6)/1e6;
 const vec=(x,y,z)=>[round(x),round(y),round(z)];
 const edge=(arr,a,b)=>{if(a!==b)arr.push([a,b])};
 function primitive(kind){
  if(!types.includes(kind))throw Error('Unknown primitive');
  const points=[],edges=[],r=.46,h=.70;
  const add=(x,y,z)=>{points.push(vec(x,y,z));return points.length-1};
  if(kind==='cube'){
   for(const z of [-r,r])for(const y of [-r,r])for(const x of [-r,r])add(x,y,z);
   for(let i=0;i<8;i++)for(const mask of [1,2,4])if(!(i&mask))edge(edges,i,i|mask);
  }else if(kind==='sphere'){
   const sides=14,rings=7;
   const north=add(0,r,0),ids=[];
   for(let j=1;j<rings;j++){
    const theta=Math.PI*j/rings,ring=[];
    for(let i=0;i<sides;i++){
     const a=i*2*Math.PI/sides;
     ring.push(add(r*Math.sin(theta)*Math.cos(a),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(a)));
    }
    ids.push(ring);
    for(let i=0;i<sides;i++)edge(edges,ring[i],ring[(i+1)%sides]);
   }
   const south=add(0,-r,0);
   for(let i=0;i<sides;i++){edge(edges,north,ids[0][i]);edge(edges,ids.at(-1)[i],south)}
   for(let j=1;j<ids.length;j++)for(let i=0;i<sides;i++)edge(edges,ids[j-1][i],ids[j][i]);
  }else if(kind==='cylinder'||kind==='cone'){
   const sides=16,base=[],top=[];
   for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides;
    base.push(add(r*Math.cos(a),-h/2,r*Math.sin(a)));
    if(kind==='cylinder')top.push(add(r*Math.cos(a),h/2,r*Math.sin(a)));
   }
   const apex=kind==='cone'?add(0,h/2,0):null;
   for(let i=0;i<sides;i++){
    edge(edges,base[i],base[(i+1)%sides]);
    if(kind==='cylinder'){edge(edges,top[i],top[(i+1)%sides]);edge(edges,base[i],top[i])}
    else edge(edges,base[i],apex);
   }
  }else if(kind==='torus'){
   const N=16,M=10,R=.42,t=.17,grid=[];
   for(let i=0;i<N;i++){
    const row=[],a=2*Math.PI*i/N;
    for(let j=0;j<M;j++){
     const b=2*Math.PI*j/M,d=R+t*Math.cos(b);
     row.push(add(d*Math.cos(a),t*Math.sin(b),d*Math.sin(a)));
    }
    grid.push(row);
   }
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    edge(edges,grid[i][j],grid[(i+1)%N][j]);
    edge(edges,grid[i][j],grid[i][(j+1)%M]);
   }
  }
  if(points.length<4||edges.length<6||points.length>240||edges.length>480)throw Error('Invalid primitive geometry');
  return {points,edges,shape:'polyline',width:1,color:'#9cdeeb',name:label[kind],
   metadata:{role:'astral-library-primitive',primitive:kind,editableXYZ:true,nonPhysical:true}};
 }
 const empty=()=>({version:1,planes:[{id:1,yaw:-.12,pitch:-.16}],strokes:[]});
 function readDraft(){
  const raw=localStorage.getItem(DRAFT);
  if(raw===null)return {raw:null,doc:empty()};
  const doc=JSON.parse(raw);
  if(doc?.version!==1||!Array.isArray(doc.planes)||!doc.planes.length||!Array.isArray(doc.strokes))throw Error(tr('Luonnoksen muoto ei kelpaa.','Unsupported draft format.'));
  if(!Number.isInteger(doc.planes[0].id)||doc.planes[0].id<=0)throw Error('Invalid plane ID');
  return {raw,doc};
 }
 function commit(previousRaw,nextDoc){
  const data=JSON.stringify(nextDoc);
  if(data.length>440000)throw Error(tr('Luonnos on liian suuri.','Draft too large.'));
  const prior=JSON.stringify({version:1,previousRaw,poseRaw:localStorage.getItem(POSE)});
  // A rollback is saved before the active workspace is updated. If backup fails, cancel.
  localStorage.setItem(BACKUP,prior);
  localStorage.setItem(DRAFT,data);
  try{sessionStorage.setItem(REOPEN,'1')}catch(_){}
  location.reload();
 }
 function add(kind){
  try{
   const data=primitive(kind),{raw,doc}=readDraft();
   const puppet=!!window.AstralK04O?.state?.()?.active;
   if(puppet&&!confirm(tr('Sätkyukko peittää muut mallit. Tallennetaanko nykyinen hahmo palautettavaksi ja aloitetaanko muodon oma 3D-työpöytä?',
    'The puppet hides other models. Back up the puppet and open a separate 3D workspace for this shape?')))return false;
   const target=puppet?empty():doc;
   if(target.strokes.length>=180)throw Error(tr('Liikaa objekteja samassa työssä.','Too many objects in the scene.'));
   data.plane=target.planes[0].id;
   data.id='astral-k053-'+kind+'-'+Date.now();
   // One real editable XYZ object; existing 2D and 3D viewers share the same strokes.
   commit(raw,{...target,strokes:[...target.strokes,data]});
   return true;
  }catch(err){say(tr('Muotoa ei voitu lisätä: ','Could not insert shape: ')+err.message);return false}
 }
 function restore(){
  try{
   const raw=localStorage.getItem(BACKUP);
   if(!raw)throw Error(tr('Palautuspistettä ei ole.','No rollback snapshot.'));
   const pack=JSON.parse(raw);
   if(pack?.version!==1||!(pack.previousRaw===null||typeof pack.previousRaw==='string'))throw Error('Invalid snapshot');
   if(pack.previousRaw!==null){
    const d=JSON.parse(pack.previousRaw);
    if(d?.version!==1||!Array.isArray(d.strokes)||!Array.isArray(d.planes))throw Error('Invalid saved draft');
   }
   if(pack.previousRaw===null)localStorage.removeItem(DRAFT);else localStorage.setItem(DRAFT,pack.previousRaw);
   if(pack.poseRaw!==null&&typeof pack.poseRaw==='string')localStorage.setItem(POSE,pack.poseRaw);
   localStorage.removeItem(BACKUP);
   try{sessionStorage.setItem(REOPEN,'1')}catch(_){}
   location.reload();
   return true;
  }catch(err){say(tr('Palautus ei onnistunut: ','Could not restore: ')+err.message);return false}
 }
 function saved(){
  try{const a=JSON.parse(localStorage.getItem(SAVED)||'[]');return Array.isArray(a)?a.filter(x=>x?.id&&typeof x.name==='string'&&typeof x.raw==='string').slice(-8):[]}
  catch(_){return []}
 }
 function saveCurrent(){
  try{
   const {raw,doc}=readDraft();
   if(!raw||!doc.strokes.length)throw Error(tr('Työpöytä on tyhjä.','The workspace is empty.'));
   if(raw.length>170000)throw Error(tr('Mallin enimmäiskoko 170 kt.','Maximum model size 170 KB.'));
   const name=prompt(tr('Mallin nimi kirjastossa','Name this model in your library'),tr('Oma 3D-malli','My 3D model'));
   if(name===null)return false;
   const clean=name.trim().slice(0,55);
   if(!clean)throw Error(tr('Mallin nimi puuttuu.','Model name required.'));
   const a=saved();a.push({id:'own-'+Date.now(),name:clean,raw});
   localStorage.setItem(SAVED,JSON.stringify(a.slice(-8)));
   renderOwn();
   say(tr('Muokattava XYZ-malli tallennettiin tähän selaimeen.','Editable XYZ model saved in this browser.'));
   return true;
  }catch(err){say(tr('Tallennus epäonnistui: ','Save failed: ')+err.message);return false}
 }
 function openOwn(id){
  try{
   const item=saved().find(x=>x.id===id);
   if(!item)throw Error('Model missing');
   const data=JSON.parse(item.raw);
   if(data?.version!==1||!Array.isArray(data.strokes)||!Array.isArray(data.planes))throw Error('Unsupported saved model');
   const {raw}=readDraft();
   if(raw&&!confirm(tr('Tallennetaanko nykyinen työ palautettavaksi ja avataanko kirjaston malli?', 'Back up current work and open this saved model?')))return false;
   commit(raw,data);
   return true;
  }catch(err){say(tr('Mallia ei voitu avata: ','Could not open model: ')+err.message);return false}
 }
 function button(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='min-height:42px;flex:1 1 105px;border:1px solid #a3a7b9;border-radius:9px;background:#1e364d;color:#f4f5ef;padding:6px 8px;font:600 12px/1.25 system-ui;touch-action:manipulation';
  b.addEventListener('click',fn);return b;
 }
 function row(){
  const d=document.createElement('div');d.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px';return d;
 }
 function heading(parent,text){
  const h=document.createElement('strong');h.textContent=text;h.style.cssText='display:block;margin:10px 0 4px';parent.appendChild(h);
 }
 function renderOwn(){
  if(!ownList)return;
  ownList.replaceChildren();
  const arr=saved();
  if(!arr.length){const p=document.createElement('span');p.textContent=tr('Ei vielä omia malleja.','No saved models yet.');ownList.append(p);return;}
  for(const m of arr)ownList.appendChild(button(m.name,()=>openOwn(m.id)));
 }
 function activePuppet(){return !!window.AstralK04O?.state?.()?.active}
 function fur(mode){
  const api=window.AstralK04R;
  if(activePuppet()&&api?.setFur?.(mode)){say(tr('Sätkyukon pintaturkki päivitetty.','Puppet fur updated.'));return}
  say(tr('Valitse ensin sätkyukko. Kissalla käytä sen omaa Turkki-valintaa.','Open the puppet first. The cat has its own fur controls.'));
 }
 function image(){
  if(!activePuppet()){say(tr('Kuvatekstuuri toimii tässä versiossa sätkyukon valitulle osalle.','Image texture currently supports the selected puppet part.'));return}
  const b=document.getElementById('k04t-image-button');
  if(!b){say(tr('Avaa ensin sätkyukon 3D-näkymä.','Open the puppet 3D view first.'));return}
  b.click();say(tr('Kuva-asetukset avattu: kamera tai galleria.','Image controls opened: camera or gallery.'));
 }
 function install(){
  if(document.getElementById('k053-library'))return true;
  const parent=document.getElementById('k04h-panel');if(!parent)return false;
  const section=document.createElement('section');section.id='k053-library';
  section.style.cssText='margin:10px 0;padding:9px;border:1px solid #7da9b5;border-radius:11px;background:#10273be8;color:#ebf8ff;font:13px/1.4 system-ui';
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent=tr('Kirjasto · muodot, mallit ja pinnat','Library · shapes, models and surfaces');
  summary.style.cssText='font-weight:750;cursor:pointer;padding:5px;min-height:38px;display:list-item';
  details.append(summary);
  heading(details,tr('Muokattavat XYZ-perusmuodot','Editable XYZ primitives'));
  const shapes=row();for(const type of types)shapes.append(button(label[type],()=>add(type)));details.append(shapes);
  const rollback=row();restoreButton=button(tr('Palauta ennen muutosta','Restore previous workspace'),restore);
  rollback.append(restoreButton);details.append(rollback);
  heading(details,tr('Valmiit mallit','Ready-made models'));
  const magicHouseButton=document.createElement('button');magicHouseButton.type='button';
  magicHouseButton.textContent=tr('🪄 UUSI PROJEKTI · Taikurin talo · Layer 1 Viemäri + Layer 2 Virtaus','🪄 NEW PROJECT · Magic house · Layer 1 Sewer + Layer 2 Flow');
  magicHouseButton.style.cssText='min-height:43px;margin:7px 0;border-radius:8px';
  magicHouseButton.onclick=async()=>{const opened=await window.AstralMagicHouseD15B?.open?.();if(!opened)say(tr('Sulje ensin nykyinen malli tai keskeneräinen muunnos.','Close current model or unfinished transform first.'));};
  details.append(magicHouseButton);
  const basementPreview=document.createElement('button');basementPreview.type='button';
  basementPreview.textContent=tr('🏠 Kellariperustukset 1:1 · raudoitus, muotit ja valu','🏠 Basement foundations 1:1 · rebar, forms, pour');
  basementPreview.style.cssText='min-height:43px;margin:6px 0;border-radius:7px';
  basementPreview.onclick=async()=>{const ok=await window.AstralBasementD15A?.open?.();
    if(!ok)say(tr('Kellarimallia ei saatu avattua. Sulje kesken oleva muunnos.','Could not open foundation workspace. Cancel any active transform.'));};
  details.append(basementPreview);
  const furOnline=document.createElement('button');furOnline.type='button';
  furOnline.textContent=tr('🧶 Turkki · WebGL-kokeilu','🧶 Fur · WebGL preview');
  furOnline.onclick=()=>{window.location.assign('./turkki/');};details.append(furOnline);
  const models=row();
  models.append(
   button(tr('Sätkyukko','Puppet'),()=>{const b=document.getElementById('k04o-open');if(b)b.click();else say(tr('Sätkyukon avaus ei ole vielä valmis.','Puppet tool not ready.'))}),
   button(tr('Kissa','Cat'),()=>{const b=document.getElementById('k04cat-start');if(b)b.click();else say(tr('Kissan avaus ei ole vielä valmis.','Cat tool not ready.'))})
  );
  const reactor=document.createElement('a');reactor.href='/reaktori/';reactor.textContent=tr('Fuusioreaktori ↗','Fusion reactor ↗');
  reactor.style.cssText='display:inline-block;min-height:40px;padding:10px;color:#95e8fc';
  models.append(reactor);details.append(models);
  heading(details,tr('Pinnat ja yksi tekstuurityökalu','Surfaces and one image-texture tool'));
  const materials=row();
  materials.append(button(tr('Lyhyt turkki','Short fur'),()=>fur('light')),
   button(tr('Pehmeä, tiheä turkki','Soft dense fur'),()=>fur('dense')),
   button(tr('Paljas pinta','Bare surface'),()=>fur('off')),
   button(tr('Oma kuva · kamera/muisti','My image · camera/gallery'),image));
  details.append(materials);
  const note=document.createElement('p');
  note.style.cssText='margin:4px 0 8px;font-size:12px;opacity:.85';
  note.textContent=tr('Kuvan sovitus toimii nyt sätkyukon valitulle 3D-osalle. Muut pinnat tulevat myöhemmin.','Image mapping currently works on a selected puppet part. Other surfaces will follow.');
  details.append(note);
  heading(details,tr('Omat muokattavat mallit · tässä selaimessa','My editable models · in this browser'));
  const mine=row();mine.append(button(tr('Tallenna työ kirjastoon','Save current model'),saveCurrent));details.append(mine);
  ownList=row();ownList.id='k053-own-models';details.append(ownList);
  status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='margin:6px 2px;font-size:12px';status.textContent=tr('Kaikki muodot säilyvät XYZ-geometriana.','All shapes remain editable XYZ geometry.');
  details.append(status);section.append(details);
  const cat=document.getElementById('k04cat-model');
  if(cat)parent.insertBefore(section,cat);else parent.append(section);
  restoreButton.hidden=localStorage.getItem(BACKUP)===null;
  renderOwn();
  return true;
 }
 window.AstralK053Library=Object.freeze({version:'K053A',types:types.slice(),primitive,add,restore,saveCurrent,openOwn,saved});
 const ready=()=>{if(install())return;
  const observer=new MutationObserver(()=>{if(install())observer.disconnect()});
  observer.observe(document.body,{childList:true,subtree:true});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

;(()=>{const s=document.createElement('script');s.src='./k04l-fur.js?v=K04Q';s.async=false;document.head.appendChild(s);})();

;(()=>{const s=document.createElement('script');s.src='./k04m-image.js?v=K04M';s.async=false;document.head.appendChild(s);})();

;(()=>{const s=document.createElement('script');s.src='./k04n-vitruvian.js?v=K04N';s.async=false;document.head.appendChild(s);})();

;(()=>{const s=document.createElement('script');s.src='./k04o-puppet.js?v=K04U';s.async=false;document.head.appendChild(s)})();

;(()=>{const s=document.createElement('script');s.src='./k04t-mobile.js?v=K04U';s.async=false;document.head.appendChild(s)})();

;(()=>{const s=document.createElement('script');s.src='./k04t-image.js?v=K04T';s.async=false;document.head.appendChild(s)})();

;(()=>{const s=document.createElement('script');s.src='./k04v-print.js?v=K04W';s.async=false;document.head.appendChild(s);})();

;(()=>{const s=document.createElement('script');s.src='./k04w-workdesk.js?v=K04W';s.async=false;document.head.appendChild(s)})();

;(()=>{const s=document.createElement('script');s.src='./k04x-original-reactor.js?v=K04X';s.async=false;document.head.appendChild(s)})();
