/* Astral D16P: one-tap assistant juggling */
(()=>{'use strict';
if(window.AstralQuickPerformanceD16P)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const A=()=>window.AstralAnimator,B=()=>window.AstralAnimationBridge;
const D=()=>window.AstralAssistantD16L,P=()=>window.AstralAssistantJuggleD16N,J=()=>window.AstralJugglingD11;
let installed=false,last=null;
function msg(fi,en,error=false){
 const el=document.getElementById('astral-quick-feedback-d16p');
 if(el){el.textContent=tr(fi,en);el.dataset.error=error?'yes':'no';}
}
function setRunning(yes){
 const b=document.getElementById('astral-quick-juggle-d16p');
 if(b){b.textContent=yes?tr('■ Lopeta temppu','■ Stop trick'):tr('🤹 Jongleeraa 3 pallolla','🤹 Juggle 3 balls');b.setAttribute('aria-pressed',String(yes));}
}
function assistant(){
 return (B()?.entities?.()||[]).filter(e=>e?.name==='Taikurin apulainen'||e?.name==='Magician assistant').at(-1)||null;
}
function perform(){
 const current=J()?.status?.();
 if(current?.active&&!current.finished&&current.actor==='assistant'){
  P()?.stop?.();setRunning(false);msg('Temppu pysäytettiin.','Trick stopped.');return{ok:true,stopped:true};
 }
 if(!window.AstralBoard3D?.getStatus?.()?.active){
  msg('Avaa ensin 3D-tila.','Open 3D mode first.',true);return{ok:false,reason:'3d'};
 }
 if(!A()?.scene||!P()?.perform||!D()?.addAssistant){
  msg('Animaatio-osat eivät latautuneet. Päivitä sivu.','Animation modules missing. Reload the page.',true);
  return{ok:false,reason:'modules'};
 }
 let actor=assistant();
 if(!actor){
  const added=D().addAssistant(false);
  if(!added?.ok){
   msg('Apulaisen lisäys epäonnistui: '+(added?.reason||'tuntematon syy'),
       'Could not add assistant: '+(added?.reason||'unknown reason'),true);
   return{ok:false,reason:'add',detail:added};
  }
  actor=assistant();
 }
 if(!actor?.id){
  msg('Apulaista ei löytynyt.','Assistant not found.',true);return{ok:false,reason:'missing'};
 }
 B()?.selectActor?.(actor.id);
 // Native focus uses the existing 3D camera and keeps all source XYZ unchanged.
 try{window.AstralShortcutNativeD14M?.focus?.()}catch(_e){}
 if(!A()?.scene?.()?.enabled)A()?.enter?.();
 const result=P().perform(3);last=result;
 if(result?.ok){
  setRunning(true);
  msg('Kolmen pallon jongleeraus käynnistyi.','Three-ball juggling started.');
 }else{
  setRunning(false);
  msg('Temppu ei käynnistynyt: '+(result?.reason||'virhe'),
      'Trick could not start: '+(result?.reason||'error'),true);
 }
 return result;
}
function install(){
 if(installed)return true;
 const play=document.getElementById('astral-anim-play');
 if(!play?.parentElement)return false;
 const wrap=document.createElement('div');wrap.id='astral-quick-performance-d16p';
 const b=document.createElement('button');b.type='button';b.id='astral-quick-juggle-d16p';
 b.textContent=tr('🤹 Jongleeraa 3 pallolla','🤹 Juggle 3 balls');
 b.setAttribute('aria-pressed','false');b.addEventListener('click',perform);
 const feedback=document.createElement('span');feedback.id='astral-quick-feedback-d16p';
 feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 feedback.textContent=tr('Käynnistä temppu tästä.','Start the trick here.');
 wrap.append(b,feedback);
 const css=document.createElement('style');css.id='astral-quick-style-d16p';
 css.textContent='#astral-quick-performance-d16p{display:flex;flex-wrap:wrap;align-items:center;gap:5px 9px;padding:6px 8px;margin:2px 0 5px;border-radius:9px;background:#193a49;border:1px solid #b7a16f;color:#fff3d7;max-width:100%;box-sizing:border-box}#astral-quick-juggle-d16p{min-height:41px;padding:7px 11px;border:1px solid #bda477;border-radius:8px;background:#9e7c43;color:#fff;font-weight:700;font-size:13px;white-space:normal;touch-action:manipulation}#astral-quick-feedback-d16p{font:12px/1.35 system-ui;flex:1 1 130px;min-width:110px;overflow-wrap:anywhere}#astral-quick-feedback-d16p[data-error="yes"]{color:#ffc9a7}';
 css.textContent+='@media(max-width:700px){#astral-quick-performance-d16p{position:fixed!important;z-index:1400!important;top:clamp(240px,30vh,365px)!important;left:12px!important;right:12px!important;width:auto!important;max-width:390px!important;margin:0!important;box-shadow:0 3px 14px #0007}}';
 document.head.append(css);
 play.parentElement.insertAdjacentElement('beforebegin',wrap);
 play.addEventListener('click',event=>{
  const scene=A()?.scene?.();
  if(scene?.enabled&&Array.isArray(scene.entries)&&(scene.entries.length===0||scene.entries.some(e=>e?.clip==='juggle'&&B()?.resolve?.(e.id)?.name==='Taikurin apulainen'))&&window.AstralBoard3D?.getStatus?.()?.active){
   event.preventDefault();event.stopImmediatePropagation();perform();
  }
 },true);
 document.addEventListener('astral:d16q-ball-frame',event=>{
  const {time,count,height}=event.detail||{};
  if(Number.isFinite(time)&&count>0&&time<11.95)
   msg(tr('Pallot liikkuvat','Balls moving')+' · '+count+' · '+time.toFixed(1)+' s · ↑ '+(Number.isFinite(height)?height.toFixed(2):'0')+' XYZ',
       tr('Pallot liikkuvat','Balls moving')+' · '+count+' · '+time.toFixed(1)+' s · ↑ '+(Number.isFinite(height)?height.toFixed(2):'0')+' XYZ');
 });
 document.addEventListener('astral:d16p-juggle-finished',event=>{
  setRunning(false);
  msg(event.detail?.caught?'Valmis: pallot saatiin kiinni.':'Temppu päättyi.',
      event.detail?.caught?'Finished: all balls caught.':'Trick finished.');
 });
 installed=true;return true;
}
let observer=null;
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{
  if(install()){observer.disconnect();observer=null;}
 });
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralQuickPerformanceD16P=Object.freeze({version:'D16P',perform,install,status:()=>({installed,last,assistant:assistant()?.id||null})});
})();