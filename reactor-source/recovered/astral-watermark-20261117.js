/* Astral entry routes 2026-11-17 */
(()=>{'use strict';const selector='.v152-watermark,.wm-label,#astral-watermark-tarot-launch,[data-astral-float-signature]';
function open(e){if(!e.target?.closest?.(selector))return;if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const en=String(document.getElementById('langBtn')?.textContent||'EN').trim()==='FI';const u=new URL('/tarot/',location.origin);u.searchParams.set('portti','nimmari');const b=new Uint8Array(16);crypto.getRandomValues(b);u.searchParams.set('avain',Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''));u.searchParams.set('lang',en?'en':'fi');location.assign(u.href);}
for(const type of ['pointerdown','mousedown','touchstart'])window.addEventListener(type,e=>{if(e.target?.closest?.(selector)){e.stopImmediatePropagation();}},{capture:true,passive:true});window.addEventListener('pointerup',open,true);window.addEventListener('click',open,true);window.addEventListener('keydown',open,true);
})();


(() => {
 function start(){
  const button=document.createElement('button');
  button.type='button';button.dataset.astralFloatSignature='';
  button.textContent='Mika Härkönen';
  button.style.cssText='position:fixed;right:8px;top:6px;z-index:2147483645;min-height:34px;padding:2px 8px;border:1px solid #546575;border-radius:6px;background:#101e2a;color:#dae6eb;font:italic 600 13px Georgia,serif;touch-action:manipulation';
  button.hidden=true;document.body.append(button);
  function sync(){
   const bar=document.querySelector('.astral-3d-float-bar');
   const rect=bar?.getBoundingClientRect();
   const floating=rect && rect.width>100 && rect.height>20 && rect.top>=0 && rect.top<innerHeight;
   button.hidden=!floating;
   if(floating){
    button.style.top=(rect.top+4)+'px';
    button.style.right=Math.max(4,innerWidth-rect.right+8)+'px';
    button.setAttribute('aria-label',String(document.getElementById('langBtn')?.textContent).trim()==='FI'?'Open Tarot':'Avaa Tarot');
   }
  }
  sync();window.addEventListener('resize',sync);setInterval(sync,900);
 }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
