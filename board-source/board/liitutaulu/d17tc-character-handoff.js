/* D17TC — direct Pupupeli <-> Liitutaulu character hand-off.
   Existing dragon packets are restored losslessly; failed imports never create a replacement. */
(()=>{'use strict';
if(window.AstralCharacterHandoffD17TC)return;
const params=new URLSearchParams(location.search);
const character=params.get('astral-character');
const allowed=['rabbit','fox','snake','dragon'];
if(!allowed.includes(character))return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let panel=null,started=false;
function api(){
 return character==='rabbit'?window.AstralRabbitCharacterD16ZR:
  character==='fox'?window.AstralFoxCharacterD16ZS:window.AstralSnakeCharacterD17SA;
}
function say(fi,en,bad=false){
 if(!panel)return;
 const s=panel.querySelector('[data-status]');
 s.textContent=tr(fi,en);s.dataset.error=bad?'true':'false';
}
async function finish(){
 if(!panel)return;
 const back=panel.querySelector('button');
 back.disabled=true;
 say('Tarkistetaan ja tallennetaan muokattu hahmo…','Validating and saving the edited character…');
 let save;
 try{
  save=character==='dragon'
   ?await window.AstralDragonLibraryExport?.exportDragon?.()
   :api()?.saveSelected?.();
 }catch(error){save={ok:false,errors:[String(error?.message||error)]};}
 if(!save?.ok){
  back.disabled=false;
  say('Hahmon tallennus epäonnistui. Peliä ei avattu; aiempi tallennus säilyi. '+(save?.errors||[save?.reason||'tuntematon virhe']).join(', '),
      'Character save failed. The game was not reopened; the previous save was preserved. '+(save?.errors||[save?.reason||'unknown error']).join(', '),true);
  return;
 }
 say('Hahmo tallennettu. Palataan Pupupeliin…','Character saved. Returning to Pupupeli…');
 try{if(window.opener&&!window.opener.closed){window.opener.postMessage({schema:'astral.character.updated.v1',character},location.origin);window.close();return;}}catch(_){}
 location.href='/pupupeli/';
}
function show(){
 if(panel)return;
 panel=document.createElement('section');panel.id='astral-d17tc-handoff';
 panel.style.cssText='position:fixed;z-index:25000;left:8px;right:8px;top:8px;max-width:460px;margin:auto;padding:10px;border:1px solid #86b8a0;border-radius:10px;background:#102b31f5;color:#f5f2e9;font:13px system-ui;box-shadow:0 5px 20px #0008';
 const title=document.createElement('strong');title.textContent=tr('Suora hahmomuokkaus','Direct character editing');
 const status=document.createElement('p');status.dataset.status='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='margin:6px 0';
 const back=document.createElement('button');back.type='button';back.textContent=tr('Tallenna ja palaa Pupupeliin','Save and return to Pupupeli');back.style.cssText='min-height:40px;padding:7px 12px;border:1px solid #9cc9ae;border-radius:7px;background:#245b4a;color:white;font-weight:700';
 back.addEventListener('click',finish);
 panel.append(title,status,back);document.body.append(panel);
}
async function prepareDragon(){
 const packageModule=await import('/games/astral-chase/dragon-character-package.mjs');
 const saved=packageModule.readDragonCharacterPacket(window.localStorage);
 if(saved.ok){
  const imported=await window.AstralDragonJoints.importPacket(saved.packet);
  if(!imported?.ok)throw Error('Tallennetun lohikäärmeen tuonti epäonnistui: '+(imported?.errors||[]).join(', '));
  return imported.existing?'Tallennettu lohikäärme löytyi jo työpöydältä. Nykyinen malli säilytettiin.':'Tallennettu lohikäärme tuotiin kokonaisena Liitutaululle.';
 }
 if(!saved.errors?.includes('character-not-saved')){
  throw Error('Hahmokirjaston tallennus on virheellinen; oletusmallia ei lisätty. '+(saved.errors||[]).join(', '));
 }
 const current=window.AstralDragonJoints.exportScene();
 if(!current?.errors?.includes('dragon-not-in-scene')){
  throw Error('Työpöydällä on jo lohikäärme tai epäselvä mallivalinta. Oletusmallia ei lisätty.');
 }
 if(typeof window.astralInsertDragon!=='function'||!window.astralInsertDragon())throw Error('Lohikäärmeen uuden mallin lisääminen epäonnistui.');
 return 'Hahmokirjastossa ei ollut aiempaa mallia. Lisättiin alkuperäinen lohikäärme uutena muokattavana mallina.';
}
async function openCharacter(){
 if(started)return;started=true;show();
 say('Avataan 3D-työpöytä ja siirretään hahmo suoraan muokattavaksi…','Opening the 3D workdesk and transferring the character directly for editing…');
 const toggle=document.getElementById('board-3d-toggle');
 if(!window.AstralBoard3D?.getStatus?.().active){
  if(!toggle){say('3D-työpöydän avauspainiketta ei löytynyt.','The 3D workdesk control was not found.',true);return;}
  toggle.click();
 }
 let attempts=0;
 const wait=async()=>{
  const active=window.AstralBoard3D?.getStatus?.().active;
  const ready=character==='dragon'
   ?typeof window.AstralDragonJoints?.importPacket==='function'&&typeof window.astralInsertDragon==='function'
   :!!api()?.add;
  if(active&&ready){
   try{
    if(character==='dragon'){
     const message=await prepareDragon();
     say(message+' Muokkaa mallia ja palaa tallentamalla.','Dragon model ready. Edit it, then save to return.');
    }else{
     const result=await api().add();
     if(!result?.ok)throw Error(result?.reason||'import-failed');
     say('Hahmo siirrettiin suoraan Liitutaululle. Muokkaa sitä ja palaa peliin tallentamalla.','Character transferred directly to Liitutaulu. Edit it, then save and return to the game.');
    }
    return;
   }catch(error){say('Hahmon siirto epäonnistui: '+String(error?.message||error),'Character transfer failed: '+String(error?.message||error),true);return;}
  }
  if(++attempts>160){say('3D-työpöytä ei valmistunut ajoissa. Päivitä sivu ja yritä uudelleen.','The 3D workdesk did not become ready in time. Reload and try again.',true);return;}
  setTimeout(wait,100);
 };
 wait();
}
window.AstralCharacterHandoffD17TC=Object.freeze({version:'D17TC.2',character,open:openCharacter});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',openCharacter,{once:true});else openCharacter();
})();
