(()=>{
'use strict';
if(window.AstralMuistitaulu)return;
const KEY='astral.liitutaulu.muistitaulu.v1', AUTO='astral.liitutaulu.luonnos2d.v1', NOTE='astral.liitutaulu.note.v1', THREE='astral.3d.draft.02cl.v1';
const en=document.documentElement.lang==='en', $=id=>document.getElementById(id);
const tr=(fi,enText)=>en?enText:fi;
const getApi=()=>window.AstralChalkboard02BO;
const archive=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}};
const read2D=()=>{try{return getApi()?.getDraft?.()||[]}catch{return []}};
const read3D=()=>{try{return localStorage.getItem(THREE)||null}catch{return null}};
const storeArchive=a=>{try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch{alert(tr('Muisti on täynnä. Vie aiempia töitä talteen ennen uutta tallennusta.','Storage is full. Export earlier work before saving.'));return false}};
const drawingKeys = [
  'astral.liitutaulu.pinnat.xyz.v1', 'astral.liitutaulu.surfaceDrawings.v1',
  'astral.liitutaulu.xyz-objects.v1', 'astral.liitutaulu.xyz-bridge.v1',
  'astral.liitutaulu.shared.bridge.v1', 'astral.liitutaulu.magnet2d.v1',
  'astral.liitutaulu.shapes2d.v1', 'astral.liitutaulu.editor-anchors2d.v1'
];
const settingKeys = [
  'astral.kirjasto.viite.v1', 'astral.kirjasto.viite.nayta.v1', 'astral.kirjasto.viite.voimakkuus.v1',
  'astral.xyz.surface.texture.alpha.v1', 'astral.xyz.surface.texture.show.v1',
  'astral.liitutaulu.magnet2d.settings.v1', 'astral.liitutaulu.3d-continuation-mode.v1',
  'astral.liitutaulu.eraser2d.size.v1', 'astral.liitutaulu.eraser3d.size.v1',
  'astral.liitutaulu.magnet2d.continuation.v1', 'astral.liitutaulu.smart-free-endpoint.v1',
  'astral.liitutaulu.snap3d.v1'
];
const projectKeys = [...drawingKeys,...settingKeys];
const readKeys = keys => Object.fromEntries(keys.map(key => [key,localStorage.getItem(key)]));
function applyKeys(values) {
  for (const [key,value] of Object.entries(values)) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key,value);
  }
}
function restoreProject(item) {
  const values = Object.fromEntries(projectKeys.map(key => [key,item.project[key]]));
  values[AUTO] = JSON.stringify(item.twoD);
  values[NOTE] = item.note || '';
  values[THREE] = item.threeD || null;
  const previous = readKeys(Object.keys(values));
  try { applyKeys(values); }
  catch {
    applyKeys(previous);
    alert(tr('Palautus epäonnistui. Tallennustila ei riitä.','Restore failed. Storage is full.'));
    return;
  }
  location.reload();
}
function validEntry(item) {
  if (!item || typeof item.name !== 'string' || !Array.isArray(item.twoD) || item.twoD.length>160 ||
      !item.twoD.every(s => window.AstralXYZBridgeB13C8.validSegment(s))) return false;
  if (item.threeD) {
    const state=JSON.parse(item.threeD);
    if (!Array.isArray(state.strokes) || !Array.isArray(state.planes) || state.strokes.length>2048) return false;
    if (!state.strokes.every(s=>Array.isArray(s.points) && s.points.length<=3200 &&
        s.points.every(p=>Array.isArray(p) && p.length===3 && p.every(Number.isFinite)))) return false;
  }
  if (item.project === undefined) return true;
  return item.project && projectKeys.every(key => item.project[key] === null || typeof item.project[key] === 'string');
}
function installImport() {
  const input=document.createElement('input'),button=document.createElement('button');
  input.type='file'; input.accept='.json,application/json'; input.hidden=true;
  button.type='button'; button.id='mem-import'; button.textContent=tr('Tuo JSON','Import JSON');
  button.onclick=()=>input.click();
  input.onchange=async()=>{
    try {
      const file=input.files[0]; if(!file)return;
      if(file.size>16*1024*1024)throw Error();
      const data=JSON.parse(await file.text());
      if(![1,2].includes(data.version)||!Array.isArray(data.archive)||!data.archive.length||!data.archive.every(validEntry))throw Error();
      const imported=data.archive.map(item=>({...item,id:crypto.randomUUID()}));
      if(storeArchive([...imported,...archive()]))render();
    } catch { alert(tr('JSON-tiedostoa ei voitu tuoda. Tarkista tiedoston muoto.','Could not import the JSON file. Check the format.')); }
    finally { input.value=''; }
  };
  $('mem-export').after(button,input);
}

function save(name){const list=archive();const item={id:String(Date.now())+'-'+Math.random().toString(36).slice(2,7),name:String(name||tr('Piirros','Drawing')).slice(0,80),when:new Date().toISOString(),project:readKeys(projectKeys),twoD:read2D(),magnet2d:window.AstralChalkboardB9?.exportGraph?.()||null,shapes2d:window.AstralChalkboardB12?.exportShapes?.()||null,anchors2d:window.AstralChalkboardB12B?.exportAnchors?.()||null,threeD:read3D(),note:$('note-input')?.value||'',reference:window.AstralKirjasto?.current?.()||null};list.unshift(item);if(!storeArchive(list))return false;render();return true}
function restore(item){if(!item)return;if(item.project){restoreProject(item);return}if(Object.prototype.hasOwnProperty.call(item,'reference'))window.AstralKirjasto?.select?.(item.reference);const two=Array.isArray(item.twoD)?item.twoD:[];try{localStorage.setItem(AUTO,JSON.stringify(two));localStorage.setItem(NOTE,item.note||'');if(item.threeD)localStorage.setItem(THREE,item.threeD);else localStorage.removeItem(THREE)}catch{alert(tr('Palautus epäonnistui: tallennustila ei riitä.','Restore failed: insufficient storage.'));return}try{getApi()?.restoreDraft?.(two);window.AstralChalkboardB9?.restoreGraph?.(item.magnet2d||null);window.AstralChalkboardB12?.restoreShapes?.(item.shapes2d||null);window.AstralChalkboardB12B?.restoreAnchors?.(item.anchors2d||null);if($('note-input')){$('note-input').value=item.note||'';$('note-input').dispatchEvent(new Event('input'))}}catch{}dialog.close();location.reload()}
function tidy(){const yes=confirm(tr('Tallennetaanko varmuuskopio ja tyhjennetään omat 2D- ja 3D-luonnokset? Julkaistuja merkintöjä ei poisteta.','Save a backup and clear your 2D and 3D drafts? Published marks will not be deleted.'));if(!yes)return;if(!save(tr('Varmuuskopio ennen tyhjennystä','Backup before clearing')))return;try{getApi()?.restoreDraft?.([]);for(const key of drawingKeys)localStorage.removeItem(key);localStorage.setItem(AUTO,'[]');localStorage.removeItem(NOTE);localStorage.removeItem(THREE);if($('note-input')){$('note-input').value='';$('note-input').dispatchEvent(new Event('input'))}}catch{alert(tr('Tyhjennys ei onnistunut.','Clearing failed.'));return}dialog.close();location.reload()}
const dialog=document.createElement('dialog');dialog.id='astral-memory';dialog.setAttribute('aria-label',tr('Muistitaulu','Memory board'));
const style=document.createElement('style');style.textContent='#astral-memory{border:1px solid #b7a870;border-radius:14px;background:#10182b;color:#fff4d7;max-width:min(94vw,440px);width:440px;max-height:78dvh;overflow:auto;padding:14px;font:14px system-ui;z-index:999999}#astral-memory::backdrop{background:#050a17cb}#astral-memory button{background:#2b3954;color:#fff4d7;border:1px solid #71809f;border-radius:8px;padding:8px 10px;min-height:39px}#astral-memory .mem-head{display:flex;justify-content:space-between;align-items:center;gap:8px}#astral-memory .mem-row{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0}#astral-memory input{width:100%;background:#1d2940;color:#fff;border:1px solid #657492;padding:8px;border-radius:8px}#astral-memory .mem-entry{border-top:1px solid #546077;padding:8px 0}#astral-memory .mem-entry p{margin:3px 0;font-size:12px;opacity:.8}#astral-memory .mem-list{margin-top:12px}#astral-memory .mem-msg{font-size:12px;opacity:.85}button.astral-memory-open{border:1px solid #9b915e;border-radius:8px;padding:6px 10px;min-height:34px;background:#263952;color:#fff0b2}';
dialog.innerHTML='<div class="mem-head"><strong>'+tr('Muistitaulu','Memory board')+'</strong><button type="button" id="mem-close">'+tr('Sulje','Close')+'</button></div><p class="mem-msg">'+tr('Tallennus on yksityinen tässä selaimessa. Säilytä tärkeät työt myös JSON-vientinä.','Saved privately in this browser. Export important work as JSON too.')+'</p><input id="mem-name" maxlength="80" placeholder="'+tr('Piirroksen nimi','Drawing name')+'"><div class="mem-row"><button type="button" id="mem-save">'+tr('Tallenna nykyinen','Save current')+'</button><button type="button" id="mem-clear">'+tr('Varmuuskopioi ja tyhjennä','Back up and clear')+'</button><button type="button" id="mem-export">'+tr('Vie JSON','Export JSON')+'</button></div><div id="mem-list" class="mem-list"></div>';
document.body.append(style,dialog);installImport();
$('mem-close').onclick=()=>dialog.close();
$('mem-save').onclick=()=>{const name=$('mem-name').value.trim()||tr('Piirros','Drawing')+' '+new Date().toLocaleString();if(save(name))$('mem-name').value=''};
$('mem-clear').onclick=tidy;
$('mem-export').onclick=()=>{const data=JSON.stringify({version:2,archive:archive()},null,2);const blob=new Blob([data],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='astral-muistitaulu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function render(){const root=$('mem-list');root.replaceChildren();for(const item of archive()){const box=document.createElement('div');box.className='mem-entry';const title=document.createElement('strong');title.textContent=item.name||tr('Piirros','Drawing');const info=document.createElement('p');info.textContent=new Date(item.when).toLocaleString()+' · 2D '+(item.twoD?.length||0)+' · 3D '+(item.threeD?tr('tallennettu','saved'):'—');if(item.reference)info.textContent+=' · '+tr('Viite','Reference')+': '+item.reference;const row=document.createElement('div');row.className='mem-row';const open=document.createElement('button');open.textContent=tr('Avaa muokattavaksi','Open for editing');open.onclick=()=>{if(confirm(tr('Nykyinen luonnos korvataan tallennetulla. Jatketaanko?','Replace your current draft with the saved version?')))restore(item)};const del=document.createElement('button');del.textContent=tr('Poista tallenne','Delete saved copy');del.onclick=()=>{if(!confirm(tr('Poistetaanko tämä tallenne pysyvästi?','Permanently delete this saved copy?')))return;storeArchive(archive().filter(v=>v.id!==item.id));render()};row.append(open,del);box.append(title,info,row);root.append(box)}if(!root.childNodes.length)root.textContent=tr('Ei tallennettuja piirroksia.','No saved drawings.')}
function launcher(parent){if(!parent||parent.querySelector('.astral-memory-open'))return;const b=document.createElement('button');b.type='button';b.className='astral-memory-open';b.textContent=tr('Muistitaulu','Memory board');b.onclick=()=>{render();dialog.showModal()};parent.append(b)}

/* ASTRAL_B6_PRIVATE_MEMORY: the archive is a background workspace, not a public board. */
function install(){
 const old=$('sheet')?.querySelectorAll('.astral-memory-open')||[];
 for(const b of old)b.remove();
 const extra=$('board-3d-more');
 if(extra)for(const b of extra.querySelectorAll('.astral-memory-open'))b.remove();
 const parent=$('b5-dock-content');
 if(!parent)return;
 launcher(parent);
 const button=parent.querySelector('.astral-memory-open');
 if(button){const label=tr('Muistitaulu · yksityinen','Memory · private');if(button.textContent!==label)button.textContent=label;}
}

const observer=new MutationObserver(()=>install());observer.observe($('stage')||document.body,{childList:true,subtree:true});install();
try{const old=JSON.parse(localStorage.getItem(AUTO)||'null');if(Array.isArray(old)&&old.length&&getApi()?.getState?.().draftSegments===0)getApi()?.restoreDraft?.(old)}catch{}
try{const n=localStorage.getItem(NOTE);if(n&&$('note-input')){$('note-input').value=n;$('note-input').dispatchEvent(new Event('input'))}}catch{}
 // A read-only view or startup must not materialize an absent legacy draft.
 // Seed from the live draft after restoration, not from an artificial empty string.
 let prev=null;
 function pollDraft(){
  try{
   const api=getApi();if(typeof api?.getDraft!=='function')return;
   const data=api.getDraft();if(!Array.isArray(data))return;
   const current=JSON.stringify(data);
   if(prev===null){prev=current;return;}
   if(current===prev)return;
   localStorage.setItem(AUTO,current);
   prev=current; // Keep the previous baseline on quota failure so the next poll can retry.
  }catch{}
 }
 pollDraft();setInterval(pollDraft,2500);
window.AstralMuistitaulu=Object.freeze({version:'01',save,archive,read2D,read3D});
})();
