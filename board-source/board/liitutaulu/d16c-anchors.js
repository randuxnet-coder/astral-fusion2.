/* ASTRAL D16C · startup scene and room-object anchor placement.
 * Reuses the existing single WebGL scene and N3 native XYZ transactions.
 */
(()=>{'use strict';
if(window.AstralHouseAttachmentsD16C)return;
const lang=document.documentElement.lang==='en',tr=(fi,en)=>lang?en:fi;
const START='astral.d16c.initial-city-once.v1',LINKS='astral.house.links.d16c.v1';
let links=[];
try{const saved=JSON.parse(localStorage.getItem(LINKS)||'null');if(Array.isArray(saved))links=saved.filter(v=>v&&typeof v.parent==='string'&&typeof v.child==='string').slice(-100)}catch(_){}
const save=()=>{try{localStorage.setItem(LINKS,JSON.stringify(links))}catch(_){} document.dispatchEvent(new CustomEvent('astral:d16c-linkchanged'));};
const recs=()=>window.AstralHouseObjectsD16B?.records?.()||[];
const bridge=()=>window.AstralAnimationBridge;
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function attach(child,parent,where='lattia'){
 const items=recs(),item=items.find(x=>x.actorId===child),room=items.find(x=>x.actorId===parent),api=bridge(),native=window.AstralK055NScene;
 if(!item||item.category!=='equipment'||!room||room.category!=='rooms'||parent===child)
  return {ok:false,reason:'invalid-types'};
 if(!['lattia','seinä'].includes(where))return {ok:false,reason:'unknown-socket'};
 if(!api?.resolve?.(parent)||!api.resolve(child)||!native?.preview||!native?.commit)
  return {ok:false,reason:'native-object-unavailable'};
 const pc=api.actorCenter(parent),cc=api.actorCenter(child);
 if(!finite3(pc)||!finite3(cc))return {ok:false,reason:'xyz'};
 const pw=room.dimensions[0],ph=room.dimensions[1],pd=room.dimensions[2];
 const cw=item.dimensions[0],ch=item.dimensions[1],cd=item.dimensions[2];
 // Snap a detachable piece into a real 3D room, with a small clearance.
 const target=where==='seinä'
  ? [pc[0]-pw/2+cw/2+.028,pc[1]-ph/2+ch/2+.02,pc[2]]
  : [pc[0]+Math.max(0,pw/4-cw/4),pc[1]-ph/2+ch/2+.02,pc[2]+Math.max(0,pd/4-cd/4)];
 const delta=target.map((x,i)=>x-cc[i]);
 if(delta.some(v=>!Number.isFinite(v)||Math.abs(v)>9.99))return {ok:false,reason:'distance'};
 if(!api.selectActor?.(child))return {ok:false,reason:'selection'};
 const outcome=native.preview({dx:delta[0],dy:delta[1],dz:delta[2],degrees:0,scale:1,axis:'y'});
 if(!outcome?.ok){native.cancel?.();return {ok:false,reason:outcome?.reason||'transform'};}
 if(!native.commit()){native.cancel?.();return {ok:false,reason:'commit'};}
 links=links.filter(x=>x.child!==child);
 links.push({child,parent,where,offset:target.map((x,i)=>x-pc[i]),kind:'native-xyz-snap',at:Date.now()});
 save();
 return {ok:true,child,parent,where,delta};
}
function unbind(child){const n=links.length;links=links.filter(x=>x.child!==child);if(links.length!==n)save();return links.length!==n;}
function reSnap(){const a=links.slice();const result=[];for(const link of a)result.push(attach(link.child,link.parent,link.where));return result;}
async function boot(){
 const params=new URLSearchParams(location.search);
 if(params.get('tyhja')==='1'||params.has('kohtaus')||params.get('uusi')==='1')return {ok:false,reason:'user-override'};
 if(localStorage.getItem(START)==='loaded')return {ok:false,reason:'previously-loaded'};
 const board=window.AstralBoard3D?.getStatus?.(),scene=window.AstralAnimator?.scene?.();
 if(!board?.active)return {ok:false,reason:'not-in-3d'};
 if((board.strokes||0)>0||(scene?.entries?.length||0)>0||(window.AstralSceneObjects?.ids?.().length||0)>0)
  return {ok:false,reason:'existing-work'};
 if(!window.AstralAnimator?.openCity)return {ok:false,reason:'missing-city-tool'};
 try{
  await window.AstralAnimator.openCity();
  const data=window.AstralAnimator.scene?.(),houses=window.AstralSceneObjects?.ids?.().length||0;
  if(houses>=6&&data?.entries?.length>=2){
   try{localStorage.setItem(START,'loaded')}catch(_){}
   return {ok:true,actors:data.entries.length,houses};
  }
  return {ok:false,reason:'city-incomplete',actors:data?.entries?.length||0,houses};
 }catch(e){return {ok:false,reason:String(e?.message||e)}}
}
function decorate(){
 const dialog=document.getElementById('astral-d16b-dialog');
 if(!dialog||document.getElementById('astral-d16c-anchors'))return;
 const section=document.createElement('details');section.id='astral-d16c-anchors';
 section.style.cssText='border-top:1px solid #8b9fae;margin-top:10px;padding-top:10px';
 const heading=document.createElement('summary');heading.textContent=tr('Magneettikiinnitys · kaluste huoneeseen','Magnetic placement · furniture into room');
 section.append(heading);
 const note=document.createElement('p');note.style.cssText='font:12px/1.45 system-ui';
 note.textContent=tr('Kiinnittää kalusteen huoneen lattiaan tai seinään. Liike ja kierto seuraavat huonetta automaattisesti, ja kalustetta voi muokata erikseen.','Attaches furniture to a room floor or wall. Movement and rotation follow the room automatically; furniture remains independently editable.');
 section.append(note);
 const parent=document.createElement('select'),child=document.createElement('select'),type=document.createElement('select');
 for(const [v,fi,en] of [['lattia','Lattia','Floor'],['seinä','Seinä','Wall']]){
  const opt=document.createElement('option');opt.value=v;opt.textContent=tr(fi,en);type.append(opt);
 }
 for(const el of [parent,child,type])el.style.cssText='display:block;width:100%;padding:7px;min-height:38px;margin:5px 0;background:#203c50;color:#fff;border:1px solid #718fa0;border-radius:7px';
 const status=document.createElement('p');status.style.cssText='font:12px system-ui;color:#d9d9b1';
 function fill(){
  const data=recs();
  for(const [select,kind] of [[parent,'rooms'],[child,'equipment']]){
   const old=select.value;select.replaceChildren();
   for(const x of data.filter(z=>z.category===kind&&bridge()?.resolve?.(z.actorId))){
    const o=document.createElement('option');o.value=x.actorId;
    const d=window.AstralHouseObjectsD16B.defs().find(z=>z.id===x.type);
    o.textContent=(lang?d?.en:d?.fi)||x.type;select.append(o);
   }
   if([...select.options].some(x=>x.value===old))select.value=old;
  }
 }
 const make=label=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='border:1px solid #e0c597;border-radius:7px;background:#315573;color:#fff;padding:7px;margin:4px 4px 6px 0';return b;};
 const snap=make(tr('Kiinnitä 3D','Snap 3D'));snap.onclick=()=>{const r=attach(child.value,parent.value,type.value);status.textContent=r.ok?tr('Liitos tallennettu ja geometria siirretty.','Link saved and geometry moved.'):'Virhe: '+r.reason;};
 const refresh=make(tr('Korjaa kohdistus','Re-align anchors'));refresh.onclick=()=>{const x=reSnap();status.textContent=tr('Päivitetyt liitokset: ','Updated links: ')+x.filter(z=>z.ok).length+'/'+x.length;};
 const reload=make(tr('Päivitä valinnat','Refresh choices'));reload.onclick=fill;
 const detach=make(tr('Irrota valittu','Unlink selected'));detach.onclick=()=>{status.textContent=unbind(child.value)?tr('Liitos poistettu. Geometria säilyy.','Link removed. Geometry stays.'):tr('Ei liitosta.','No link.');};
 section.append(parent,child,type,snap,refresh,reload,detach,status);
 dialog.append(section);dialog.addEventListener('toggle',fill);fill();
}
function compact(){
 // Keep floating inspect tools accessible, but unclutter the canvas by default.
 if(document.getElementById('astral-d16c-quick-toggle'))return;
 const stage=document.getElementById('board-wrap');if(!stage)return;
 const style=document.createElement('style');
 style.textContent='body#astral-3d-active.d16c-compact:not(.d16c-expanded) #astral-architect-toggle-d14n,body#astral-3d-active.d16c-compact:not(.d16c-expanded) #astral-tricks-d11,body#astral-3d-active.d16c-compact:not(.d16c-expanded) #astral-viewer-quick-d14f,body#astral-3d-active.d16c-compact:not(.d16c-expanded) #astral-light-quick-d14i{display:none!important}#astral-d16c-quick-toggle{position:absolute;right:9px;top:8px;z-index:120;background:#1e4965;color:#ffe6ba;border:1px solid #c9ae7c;border-radius:9px;padding:7px 10px;min-height:38px;font:600 12px system-ui}body:not(#astral-3d-active) #astral-d16c-quick-toggle{display:none!important}';
 document.head.append(style);
 const btn=document.createElement('button');btn.id='astral-d16c-quick-toggle';btn.textContent=tr('Työkalut ▾','Tools ▾');
 btn.onclick=()=>{const open=document.body.classList.toggle('d16c-expanded');btn.textContent=tr(open?'Työkalut ▴':'Työkalut ▾',open?'Tools ▴':'Tools ▾');};
 stage.append(btn);document.body.classList.add('d16c-compact');
}
function init(){
 decorate();compact();
 // Runs only for truly empty saved workspaces and only once per origin.
 setTimeout(()=>{boot().then(x=>{window.AstralHouseAttachmentsD16C._lastBoot=x;});},350);
}
window.AstralHouseAttachmentsD16C={version:'D16C',attach,unbind,reSnap,links:()=>JSON.parse(JSON.stringify(links)),boot,status:()=>({links:links.length,lastBoot:window.AstralHouseAttachmentsD16C._lastBoot||null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();