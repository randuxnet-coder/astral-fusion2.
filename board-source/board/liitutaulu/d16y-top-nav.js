/* Astral D16Y: reuse existing upper 2D/3D/Animoi/Mallit navigation.
   Move the real controls, preserve their existing event handlers and panels. */
(()=>{'use strict';
if(window.AstralTopNavigationD16Y)return;
let installed=false,observer=null;
const $=id=>document.getElementById(id);
const is3D=()=>document.body?.id==='astral-3d-active';
function closeIfOpen(button,panel){
 if(button&&panel&&!panel.hidden)button.click();
}
function install(){
 if(installed)return true;
 const nav=$('board-3d-choice'),outfits=$('astral-d16s-toggle'),tricks=$('astral-d16r-toggle');
 const outfitPanel=$('astral-d16s-panel'),trickPanel=$('astral-d16r-panel');
 if(!nav||!outfits||!tricks||!outfitPanel||!trickPanel)return false;
 const css=document.createElement('style');css.id='astral-d16y-top-css';
 css.textContent=[
 '#board-3d-choice{box-sizing:border-box!important;max-width:calc(100% - 16px)!important;gap:2px!important;overflow-x:auto!important;scrollbar-width:none;overscroll-behavior-x:contain;white-space:nowrap}',
 '#board-3d-choice::-webkit-scrollbar{display:none}',
 '#board-3d-choice button{min-width:0!important;min-height:36px!important;padding:5px 7px!important;font-size:11px!important;flex:0 0 auto!important;white-space:nowrap!important;touch-action:manipulation}',
 '#board-3d-choice #astral-d16s-toggle,#board-3d-choice #astral-d16r-toggle{position:static!important;margin:0!important;height:auto!important;box-shadow:none!important}',
 'body:not(#astral-3d-active) #board-3d-choice #astral-d16s-toggle,body:not(#astral-3d-active) #board-3d-choice #astral-d16r-toggle{display:none!important}',
 '#astral-d16s{top:calc(14.5% + 48px)!important;left:5.5%!important;right:auto!important;width:min(355px,89%)!important;max-width:89%!important}',
 '#astral-animation-browser-d16r{top:calc(14.5% + 48px)!important;left:5.5%!important;right:auto!important;width:min(355px,89%)!important;max-width:89%!important}',
 '#astral-d16s-panel,#astral-d16r-panel{max-width:100%!important;max-height:min(64dvh,490px)!important;overflow-y:auto!important;overscroll-behavior:contain}',
 '#astral-d16r-feedback{display:none!important}',
 '@media(max-width:375px){#board-3d-choice button{padding:5px 5px!important;font-size:10px!important}}',
 '@media(max-height:550px){#astral-d16s-panel,#astral-d16r-panel{max-height:47dvh!important}}'
 ].join('\n');
 document.head.append(css);
 outfits.textContent='🎨 Asusteet';outfits.setAttribute('aria-label','Asusteet');
 tricks.textContent='🎩 Temput';tricks.setAttribute('aria-label','Hahmot ja temput');
 outfits.setAttribute('aria-controls','astral-d16s-panel');
 tricks.setAttribute('aria-controls','astral-d16r-panel');
 nav.append(outfits,tricks);
 const exclusive=(own,other,otherPanel)=>{
  if(!is3D())return;
  if(!own.hidden){
   closeIfOpen($('astral-d16r-toggle'),$('astral-d16r-panel'));
   const texturePanel=$('d17tb-character-textures');
   if(texturePanel)texturePanel.style.display='none';
   closeIfOpen(other,otherPanel);
   const models=$('k04h-panel'),modelToggle=$('k04h-toggle');
   closeIfOpen(modelToggle,models);
  }
 };
 outfits.addEventListener('click',ev=>{exclusive(outfitPanel,tricks,trickPanel);ev.stopPropagation()});
 tricks.addEventListener('click',ev=>{exclusive(trickPanel,outfits,outfitPanel);ev.stopPropagation()});
 const model=$('k04h-toggle');
 if(model)model.addEventListener('click',()=>{
  const panel=$('k04h-panel');
  if(panel&&!panel.hidden){closeIfOpen($('astral-d16r-toggle'),$('astral-d16r-panel'));closeIfOpen(outfits,outfitPanel);closeIfOpen(tricks,trickPanel)}
 });
 for(const button of nav.querySelectorAll('button')){
  if(button===outfits||button===tricks||button===model)continue;
  button.addEventListener('click',()=>{
   closeIfOpen($('astral-d16r-toggle'),$('astral-d16r-panel'));
   closeIfOpen(outfits,outfitPanel);closeIfOpen(tricks,trickPanel);
   const models=$('k04h-panel'),modelToggle=$('k04h-toggle');
   closeIfOpen(modelToggle,models);
  });
 }
 installed=true;
 return true;
}
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{if(install()){observer.disconnect();observer=null}});
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralTopNavigationD16Y=Object.freeze({version:'D16Y',install,status:()=>({installed,topNav:installed&&!!$('board-3d-choice')?.contains($('astral-d16s-toggle')),tricks:installed&&!!$('board-3d-choice')?.contains($('astral-d16r-toggle'))})});
})();