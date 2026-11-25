/* Astral D16D: single-click animation viewing, original WebGL and timeline. */
(()=>{'use strict';
if(window.AstralPresentationD16D)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
let presenting=false,raf=0,lastSync=0;
const animator=()=>window.AstralAnimator;
const scene=()=>animator()?.scene?.()||null;
function nodes(){
 const board=document.getElementById('board-wrap');if(!board)return null;
 let open=document.getElementById('astral-d16d-open');
 let mini=document.getElementById('astral-d16d-mini');
 if(open&&mini)return {open,mini};
 const style=document.createElement('style');style.id='astral-d16d-style';
 style.textContent='#astral-d16d-open{position:absolute;left:10px;top:8px;z-index:129;min-height:41px;padding:7px 12px;border:1px solid #e2c48d;border-radius:9px;color:#ffefcb;background:#23435a;font:600 13px system-ui;box-shadow:0 2px 7px #0008}#astral-d16d-mini{position:absolute;z-index:160;left:9px;right:9px;bottom:12px;display:none;align-items:center;gap:7px;min-height:54px;padding:7px 8px;background:#0d2a3bef;border:1px solid #dfbf81;border-radius:12px;box-sizing:border-box;box-shadow:0 2px 18px #0009}#astral-d16d-mini button{min-height:40px;flex-shrink:0;padding:5px 10px;border-radius:8px;background:#29495f;color:#fff1c9;border:1px solid #bc9b6b;font:600 13px system-ui}#astral-d16d-mini input[type=range]{flex:1 1 45px;min-width:40px;accent-color:#d3a95e}#astral-d16d-clock{font:12px system-ui;color:#e8e2d4;white-space:nowrap;min-width:50px;text-align:center;font-variant-numeric:tabular-nums}body.astral-d16d-present #astral-animation-dock{display:none!important}body.astral-d16d-present #astral-d16c-quick-toggle,body.astral-d16d-present #astral-d16d-open{display:none!important}body.astral-d16d-present #astral-d16d-mini{display:flex!important}body:not(#astral-3d-active) #astral-d16d-open,body:not(#astral-3d-active) #astral-d16d-mini{display:none!important}@media(max-width:380px){#astral-d16d-mini{gap:4px}#astral-d16d-mini button{padding:5px 7px}#astral-d16d-clock{font-size:11px;min-width:44px}}';
 document.head.append(style);
 open=document.createElement('button');open.type='button';open.id='astral-d16d-open';open.textContent=tr('▶ Esitys','▶ Watch');open.setAttribute('aria-label',tr('Näytä animaatio ilman valikoita','Show animation without menus'));
 mini=document.createElement('div');mini.id='astral-d16d-mini';mini.setAttribute('role','group');mini.setAttribute('aria-label',tr('Animaation pienet ohjaimet','Compact animation controls'));
 const play=document.createElement('button');play.id='astral-d16d-play';play.type='button';play.textContent=tr('▶ Toista','▶ Play');
 const range=document.createElement('input');range.id='astral-d16d-range';range.type='range';range.min='0';range.max='12';range.step='0.1';range.value='0';range.setAttribute('aria-label',tr('Animaation aikajana','Animation timeline'));
 const clock=document.createElement('span');clock.id='astral-d16d-clock';clock.textContent='0.0 / 12.0 s';
 const edit=document.createElement('button');edit.id='astral-d16d-edit';edit.type='button';edit.textContent=tr('Muokkaa','Edit');edit.setAttribute('aria-label',tr('Näytä animaation muokkausvalikot','Show animation editing menus'));
 mini.append(play,range,clock,edit);board.append(open,mini);
 open.addEventListener('click',()=>{if(setPresent(true)&&scene()?.entries?.length&&!scene()?.playing)animator()?.play?.();});
 edit.addEventListener('click',()=>setPresent(false));
 play.addEventListener('click',()=>{if(!scene()?.enabled)animator()?.enter?.();animator()?.play?.();sync(true)});
 range.addEventListener('input',()=>{const n=Number(range.value);if(Number.isFinite(n))animator()?.previewAt?.(n);sync(true)});
 return {open,mini};
}
function sync(force=false){
 if(!nodes())return;
 const sc=scene(),play=document.getElementById('astral-d16d-play'),range=document.getElementById('astral-d16d-range'),clock=document.getElementById('astral-d16d-clock');
 if(!play||!range||!clock)return;
 const max=Number(document.getElementById('astral-anim-time')?.max)||12,total=Number.isFinite(max)?Math.max(1,max):12;
 const t=Math.min(total,Math.max(0,Number(sc?.time)||0));
 range.max=String(total);if(document.activeElement!==range||force)range.value=String(t);
 clock.textContent=t.toFixed(1)+' / '+total.toFixed(1)+' s';
 play.textContent=sc?.playing?tr('⏸ Tauko','⏸ Pause'):tr('▶ Toista','▶ Play');
 play.setAttribute('aria-label',sc?.playing?tr('Keskeytä animaatio','Pause animation'):tr('Käynnistä animaatio','Play animation'));
}
function tick(stamp){if(presenting&&(document.body.id!=='astral-3d-active'||!scene()?.enabled)){setPresent(false);return;}if(!presenting){raf=0;return;}if(stamp-lastSync>=150){lastSync=stamp;sync();}raf=requestAnimationFrame(tick);}
function setPresent(next){
 if(next&&document.body.id!=='astral-3d-active')return false;
 if(next&&!scene()?.enabled)animator()?.enter?.();
 if(next&&!scene()?.enabled)return false;
 presenting=!!next;document.body.classList.toggle('astral-d16d-present',presenting);
 if(presenting&&!raf)raf=requestAnimationFrame(tick);
 if(!presenting&&raf){cancelAnimationFrame(raf);raf=0;}
 sync(true);return true;
}
function init(){
 nodes();
 document.getElementById('astral-animate-switch')?.addEventListener('click',()=>{
  requestAnimationFrame(()=>{const sc=scene();
   if(sc?.enabled&&(sc.entries?.length||0)>0){if(setPresent(true)&&!sc.playing)animator()?.play?.();}
   if(!sc?.enabled)setPresent(false);
  });
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.AstralPresentationD16D=Object.freeze({version:'D16D',open:()=>setPresent(true),edit:()=>setPresent(false),status:()=>({presenting,scene:scene()?{enabled:scene().enabled,playing:scene().playing,time:scene().time}:null})});
})();