/* Astral D16Z: visible Magician/Assistant on the same two-row upper bar.
   Models opens a short launcher; legacy catalog remains expandable. */
(()=>{'use strict';
if(window.AstralCharactersTopD16Z)return;
const $=id=>document.getElementById(id), tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let installed=false,observer=null;
const is3d=()=>document.body?.id==='astral-3d-active';
function hideOther(){
 for(const [button,panel] of [['astral-d16s-toggle','astral-d16s-panel'],['astral-d16r-toggle','astral-d16r-panel'],['k04h-toggle','k04h-panel']]){
  const b=$(button),p=$(panel);if(b&&p&&!p.hidden)b.click();
 }
 const d=$('b5-dock-content'),toggle=$('b5-dock-toggle');
 if(d&&!d.hidden&&toggle)toggle.click();
}
function message(txt,failed=false){
 const note=$('astral-d16z-status');
 if(note){note.textContent=txt;note.hidden=true;note.dataset.error=failed?'true':'false';}
 const native=$('astral-anim-status');if(native)native.textContent=txt;
}
function addMagician(){
 if(!is3d())return{ok:false,reason:'open-3d'};
 hideOther();
 let result;
 try{result=window.AstralMagicianD16V?.setup?.()||{ok:false,reason:'unavailable'};}
 catch(e){result={ok:false,reason:String(e?.message||e)}}
 if(result.ok)message(tr('Taikuri valittu 3D-näkymään. Hattu ja pupu ovat mukana.','Magician selected in 3D, with hat and rabbit.'));
 else message(tr('Taikuria ei voitu lisätä: ','Unable to add magician: ')+(result.reason||'?'),true);
 return result;
}
async function addLibraryCharacter(kind){
 const map={
  rabbit:{api:'AstralRabbitCharacterD16ZR',method:'add',fi:'Pupu',en:'Rabbit'},
  fox:{api:'AstralFoxCharacterD16ZS',method:'add',fi:'Kettu',en:'Fox'},
  snake:{api:'AstralSnakeCharacterD17SA',method:'add',fi:'Käärme',en:'Snake'}
 };
 const item=map[kind];if(!item)return{ok:false,reason:'unknown-character'};
 hideOther();
 const bridge=window[item.api];
 let result;
 try{result=await bridge?.[item.method]?.()||{ok:false,reason:'library-unavailable'};}
 catch(e){result={ok:false,reason:String(e?.message||e)}}
 const ok=!!result?.ok;
 message(ok?tr(item.fi+' avattiin uuteen 3D-työpöytään.',item.en+' opened on the new 3D desk.'):
  tr(item.fi+' ei auennut: ','Unable to open '+item.en+': ')+(result?.reason||'?'),!ok);
 return result;
}
function addAssistant(){
 if(!is3d())return{ok:false,reason:'open-3d'};
 hideOther();
 const bridge=window.AstralAnimationBridge;
 const existing=bridge?.entities?.()?.find(e=>e.name==='Taikurin apulainen');
 if(existing){
  bridge?.selectActor?.(existing.id);
  message(tr('Apulainen valittu.','Assistant selected.'));
  return{ok:true,id:existing.id,existing:true};
 }
 let result;
 try{result=window.AstralAssistantD16L?.addAssistant?.(false)||{ok:false,reason:'unavailable'};}
 catch(e){result={ok:false,reason:String(e?.message||e)}}
 message(result.ok?tr('Apulainen lisätty 3D-näkymään.','Assistant added to 3D.'):
   tr('Apulaista ei voitu lisätä: ','Unable to add assistant: ')+(result.reason||'?'),!result.ok);
 return result;
}
function control(fi,en,id,fn){
 const b=document.createElement('button');b.type='button';b.id=id;b.textContent=tr(fi,en);
 b.title=tr('Lisää tai valitse '+fi,'Add or select '+en);b.setAttribute('aria-label',tr('Lisää tai valitse '+fi,'Add or select '+en));
 b.addEventListener('click',e=>{e.stopPropagation();fn()});return b;
}
function tidyModels(){
 const panel=$('k04h-panel');if(!panel||$('astral-d16z-model-quick'))return;
 // Keep all original direct children in place for late-loading plugins.
 const quick=document.createElement('section');quick.id='astral-d16z-model-quick';
 const heading=document.createElement('strong');heading.textContent=tr('Aloita hahmosta','Start with a character');
 const row=document.createElement('div');row.className='astral-d16z-actions';
 row.append(
  control('🐇 Lisää pupu','🐇 Add rabbit','astral-d16z-model-rabbit',()=>addLibraryCharacter('rabbit')),
  control('🦊 Lisää kettu','🦊 Add fox','astral-d16z-model-fox',()=>addLibraryCharacter('fox')),
  control('🐍 Lisää käärme','🐍 Add snake','astral-d16z-model-snake',()=>addLibraryCharacter('snake')),
  control('🎩 Lisää taikuri','🎩 Add magician','astral-d16z-model-magician',addMagician),
  control('👩 Lisää apulainen','👩 Add assistant','astral-d16z-model-assistant',addAssistant)
 );
 const details=document.createElement('details');details.id='astral-d16z-more-models';
 const summary=document.createElement('summary');summary.textContent=tr('Muut mallit ja asetukset','Other models and settings');
 details.append(summary);
 // Do not reparent the old model buttons. K04V Print, model importers and
 // later extensions still call panel.insertBefore(button, existingChild).
 // Only the CSS visibility changes; native DOM ownership stays intact.
 panel.dataset.expanded='false';
 details.addEventListener('toggle',()=>{panel.dataset.expanded=details.open?'true':'false';});
 quick.append(heading,row);
 panel.append(quick,details);
 const close=document.createElement('button');close.type='button';close.textContent=tr('Sulje mallit','Close models');
 close.id='astral-d16z-model-close';
 close.addEventListener('click',()=>$('k04h-toggle')?.click());
 panel.append(close);
}
function install(){
 if(installed)return true;
 const nav=$('board-3d-choice'),outfit=$('astral-d16s-toggle'),tricks=$('astral-d16r-toggle');
 if(!nav||!outfit||!tricks||!$('k04h-panel')||!window.AstralMagicianD16V||!window.AstralAssistantD16L)return false;
 const css=document.createElement('style');css.id='astral-d16z-css';
 css.textContent=[
 'body#astral-3d-active #board-3d-choice{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-rows:minmax(36px,auto)!important;column-gap:2px!important;row-gap:3px!important;box-sizing:border-box!important;width:calc(100% - 30px)!important;max-width:calc(100% - 30px)!important;right:8px!important;overflow:visible!important;z-index:2200!important;white-space:normal!important}',
 'body#astral-3d-active #board-3d-choice button{width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box!important;min-height:37px!important;height:auto!important;padding:5px 2px!important;font-size:10px!important;line-height:1.15!important;white-space:normal!important;overflow-wrap:normal!important}',
 'body#astral-3d-active #board-3d-choice #astral-d16z-magician,body#astral-3d-active #board-3d-choice #astral-d16z-assistant{background:#5a4465!important;color:#ffe9c5!important}',
 'body#astral-3d-active #board-3d-choice #astral-d16r-toggle,body#astral-3d-active #board-3d-choice #astral-d16s-toggle{font-size:10px!important}',
 'body#astral-3d-active #astral-d16s,body#astral-3d-active #astral-animation-browser-d16r{top:calc(14.5% + 92px)!important;left:5.5%!important;z-index:2100!important}',
 'body#astral-3d-active #k04h-panel{top:calc(14.5% + 92px)!important;z-index:2100!important;max-height:min(50dvh,440px)!important;box-sizing:border-box!important;overflow:auto!important}',
 '#astral-d16z-model-quick{display:grid;gap:8px;margin-bottom:9px}',
 '#k04h-panel:not([data-expanded="true"]) > :not(#astral-d16z-model-quick):not(#astral-d16z-more-models):not(#astral-d16z-model-close){display:none!important}',
 '#astral-d16z-model-quick .astral-d16z-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}',
 '#k04h-panel #astral-d16z-model-quick button{min-width:0!important;width:100%!important;font-size:12px!important}',
 '#astral-d16z-more-models{margin:8px 0;border-top:1px solid #a48b62;padding-top:8px}',
 '#astral-d16z-more-models summary{padding:8px 2px;cursor:pointer;font-weight:700}',
 'body#astral-3d-active #astral-d16z-status{position:absolute;z-index:2150;left:5%;right:5%;bottom:18%;padding:8px 12px;border:1px solid #cfb77e;background:#142b3ced;color:#f7e6c2;border-radius:9px;text-align:center;font:12px/1.4 system-ui;pointer-events:none}',
 '#astral-d16z-status[hidden]{display:none!important}',
 '#astral-d16z-status[data-error=true]{color:#ffbcb4}',
 'body:not(#astral-3d-active) #board-3d-choice{display:flex!important;flex-wrap:nowrap!important;grid-template-columns:none!important;grid-auto-rows:auto!important;width:auto!important;max-width:calc(100% - 24px)!important;overflow-x:auto!important;right:auto!important;z-index:9!important}',
 'body:not(#astral-3d-active) #board-3d-choice button{width:auto!important;min-width:47px!important;max-width:none!important;flex:0 0 auto!important;min-height:36px!important;height:auto!important;padding:5px 10px!important;font-size:12px!important;white-space:nowrap!important}',
 'body:not(#astral-3d-active) #board-3d-choice #astral-d16z-magician,body:not(#astral-3d-active) #board-3d-choice #astral-d16z-assistant{display:none!important}',
 'body:not(#astral-3d-active) #astral-d16z-status{display:none!important}',
 'body:not(#astral-3d-active) #astral-d16z-model-quick{display:none!important}',
 '@media(max-width:365px){body#astral-3d-active #board-3d-choice button{font-size:9px!important;padding:5px 1px!important}}'
 ].join('');
 document.head.append(css);
 const mage=control('🎩 Taikuri','🎩 Magician','astral-d16z-magician',addMagician);
 const aide=control('👩 Apulainen','👩 Assistant','astral-d16z-assistant',addAssistant);
 nav.insertBefore(mage,outfit);nav.insertBefore(aide,outfit);
 const status=document.createElement('div');status.id='astral-d16z-status';status.hidden=true;
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');$('stage')?.append(status);
 tidyModels();
 installed=true;return true;
}
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{if(install()){observer.disconnect();observer=null;}});
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralCharactersTopD16Z=Object.freeze({version:'D16ZE',install,addMagician,addAssistant,status:()=>({installed})});
})();