/* ASTRAL D16E — Native free-fly camera and preset selector for D16D presentation.
   No new renderer, clock, geometry, or animation canvas. */
(()=>{'use strict';
if(window.AstralPresentationControlsD16E)return;
const en=document.documentElement.lang==='en',tr=(fi,english)=>en?english:fi;
let busy=false,booted=false,activeMode='free';
const scene=()=>window.AstralAnimator?.scene?.()||null;
const presenting=()=>!!window.AstralPresentationD16D?.status?.().presenting;
const cam=()=>window.AstralCameraControlsD08e;
const modes=()=>window.AstralViewModesD14A;
function free(){
 const A=modes(),C=cam();
 if(A?.mode?.()==='free'&&C?.status?.()?.navigation){activeMode='free';update();return true;}
 if(!A?.setMode||!C?.enable)return false;
 const mode=A.setMode('free'),nav=C.enable(true);
 const result=mode!==false&&nav!==false;
 if(result)activeMode='free';
 update();
 return result;
}
function follow(){
 const A=modes(),C=cam(),S=scene(),actors=A?.status?.()?.available||[];
 const ids=[S?.selected,S?.focusedActorId,...(S?.entries||[]).map(e=>e.id)].filter(Boolean);
 const target=ids.find(id=>actors.some(e=>e.id===id))||actors[0]?.id;
 if(!target||!A?.choose?.(target))return false;
 const ok=A.setMode('follow')!==false;
 if(ok){C?.enable?.(true);activeMode='follow';}
 update();return ok;
}
function vertical(delta){
 if(activeMode!=='free'&&!free())return false;
 return cam()?.vertical?.(delta)===true;
}
function update(){
 const f=document.getElementById('astral-d16e-free'),q=document.getElementById('astral-d16e-follow');
 if(!f||!q)return;
 const navigation=cam()?.status?.()?.navigation;
 const isFree=modes()?.mode?.()==='free'&&!!navigation;
 f.setAttribute('aria-pressed',String(isFree));q.setAttribute('aria-pressed',String(!isFree));
 f.style.background=isFree?'#8b7041':'#284760';q.style.background=!isFree?'#8b7041':'#284760';
}
function displayMessage(value){
 const m=document.getElementById('astral-d16e-message');
 if(m){m.textContent=value;m.hidden=!value;}
}
async function choosePreset(value){
 if(busy||!value||value==='current')return false;
 const A=window.AstralAnimator;if(!A?.openPresetD16E)return false;
 busy=true;displayMessage(tr('Rakennetaan valittua kohtausta…','Preparing selected scene…'));
 try{
  const result=await A.openPresetD16E(value);
  if(!result?.ok){displayMessage(tr('Kohtausta ei voitu avata: ','Unable to open scene: ')+(result?.reason||value));return false;}
  free();
  displayMessage(tr('Kohtaus valmis: ','Scene ready: ')+(value==='circus'?tr('Sirkus','Circus'):tr('Taikatemppu','Magic trick')));
  return true;
 }catch(e){displayMessage(tr('Kohtaus ei avautunut: ','Could not load scene: ')+String(e?.message||e));return false;}
 finally{busy=false;const el=document.getElementById('astral-d16e-scene');if(el)el.value='current';}
}
function button(id,txt,fn){
 const b=document.createElement('button');b.id=id;b.type='button';b.textContent=txt;
 b.style.cssText='min-height:35px;padding:4px 7px;border-radius:7px;font:600 12px system-ui;border:1px solid #b69c74;background:#284760;color:#f8e9ca;flex-shrink:0;touch-action:manipulation';
 b.addEventListener('click',fn);return b;
}
function addControls(){
 const mini=document.getElementById('astral-d16d-mini');
 if(!mini||document.getElementById('astral-d16e-free'))return false;
 const style=document.createElement('style');
 style.textContent='body.astral-d16d-present #astral-camera-nav-bar{display:none!important}body.astral-d16d-present #astral-tricks-d11,body.astral-d16d-present #astral-viewer-quick-d14f,body.astral-d16d-present #astral-light-quick-d14i{display:none!important}#astral-d16d-mini{flex-direction:column!important;align-items:stretch!important;gap:3px!important;padding:5px 7px!important;min-height:78px!important}#astral-d16e-main,#astral-d16e-movement{display:flex;align-items:center;gap:5px;width:100%}#astral-d16e-main{min-height:38px}#astral-d16e-main #astral-d16d-range{flex:1;min-width:30px}#astral-d16e-movement{min-height:36px}#astral-d16e-movement button{min-height:35px!important}#astral-d16e-scene{min-width:82px;max-width:122px;flex:1 1 88px;min-height:35px;background:#233f52;border:1px solid #b69c74;border-radius:8px;color:#f7ead0;padding:5px 1px;font:600 12px system-ui}#astral-d16e-message{font:11px/1.2 system-ui;color:#ffdeaa;text-align:center;padding:0 2px}#astral-d16e-message[hidden]{display:none!important}@media(max-width:380px){#astral-d16e-main,#astral-d16e-movement{gap:3px}#astral-d16e-movement button{font-size:11px;padding:4px 5px}#astral-d16e-scene{max-width:105px;font-size:11px}}';
 document.head.append(style);
 const main=document.createElement('div');main.id='astral-d16e-main';
 const prior=[...mini.children];for(const el of prior)main.append(el);
 mini.append(main);
 const row=document.createElement('div');row.id='astral-d16e-movement';
 const freeBtn=button('astral-d16e-free',tr('📷 Vapaa 3D','📷 Free 3D'),free);
 const followBtn=button('astral-d16e-follow',tr('👁 Seuraa','👁 Follow'),()=>{
  if(!follow())displayMessage(tr('Valitse seurattava hahmo.','Choose an actor to follow.'));
 });
 const up=button('astral-d16e-up','↑',()=>vertical(.12));
 const down=button('astral-d16e-down','↓',()=>vertical(-.12));
 for(const [el,name] of [[up,tr('Kamera ylös','Camera up')],[down,tr('Kamera alas','Camera down')]]){
  el.setAttribute('aria-label',name);el.title=name;
 }
 const preset=document.createElement('select');preset.id='astral-d16e-scene';preset.setAttribute('aria-label',tr('Valitse esitys','Choose show'));
 for(const [value,fi,eng] of [['current','🎬 Kohtaukset','🎬 Scenes'],['magic','🎩 Taikatemppu','🎩 Magic trick'],['circus','🎪 Sirkus','🎪 Circus']]){
  const option=document.createElement('option');option.value=value;option.textContent=tr(fi,eng);preset.append(option);
 }
 preset.addEventListener('change',()=>choosePreset(preset.value));
 row.append(freeBtn,followBtn,up,down,preset);mini.append(row);
 const msg=document.createElement('div');msg.id='astral-d16e-message';msg.hidden=true;mini.append(msg);
 update();
 return true;
}
function initial(){
 if(booted)return;booted=true;
 addControls();
 const start=document.getElementById('astral-animate-switch');
 const manual=document.getElementById('astral-d16d-open');
 // D16D's own click handler executes first and enables its compact presentation.
 const onOpen=()=>requestAnimationFrame(()=>{if(presenting())free();});
 start?.addEventListener('click',onOpen);
 manual?.addEventListener('click',onOpen);
 document.getElementById('astral-d16d-edit')?.addEventListener('click',()=>displayMessage(''));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initial,{once:true});else initial();
window.AstralPresentationControlsD16E=Object.freeze({
 version:'D16E',free,follow,vertical,choosePreset,status:()=>({
 camera:cam()?.status?.(),mode:modes()?.mode?.(),scene:scene()?{playing:scene().playing,time:scene().time,sections:scene().timeline?.sections?.length}:null
 })
});
})();