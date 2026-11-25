/* Astral K04X — original reactor WebGL inside the clean XYZ board.
 * Uses only the existing Astral reactor renderer. Native sector editing
 * remains in K04W's Muokkaa 3D view; no fictitious STL conversion.
 */
(()=>{'use strict';
 if(window.AstralK04X)return;
 const fi=document.documentElement.lang!=='en';
 const say=(a,b)=>fi?a:b;
 let frame=null,phase='idle',panel=null,canvas=null,tries=0,
     starts=0,pauses=0,error='',visible=false;
 const app=()=>window.AstralK04W?.state?.();
 const wanted=()=>{const s=app();return !!(s?.loaded&&s.mode==='reactor'&&s.view==='sphere'&&!s.edit&&document.body.id==='astral-3d-active')};
 function start(){
   const desk=document.getElementById('k04w-desk');if(!desk)return;
   frame=document.createElement('iframe');frame.id='k04x-original-reactor';
   frame.title=say('Astralin alkuperäinen reaktorikammio','Original Astral reactor chamber');
   frame.src=location.origin+'/?astralEmbedded=K04X';frame.setAttribute('allow','accelerometer; gyroscope');
   frame.style.cssText='position:absolute;top:85px;left:0;width:100%;height:calc(100% - 85px);border:0;z-index:1;background:#091a27;opacity:0;pointer-events:none;touch-action:auto;';
   frame.addEventListener('load',()=>{phase='ready-to-prepare';tries=0});
   frame.addEventListener('error',()=>{phase='failed';error='Reaktorin lataus epäonnistui';suspend()});
   desk.append(frame);phase='loading';starts++;
 }
 function prepare(){
   try{
     const doc=frame?.contentDocument,win=frame?.contentWindow;
     if(!doc||!win||win.location.origin!==location.origin)return false;
     if(!win.AstralCutawayV1?.getStatus?.()?.glReady)return false;
     const p=doc.getElementById('reactor-3d-panel-v0130'),
           c=doc.getElementById('reactor-3d-canvas-v0130');
     if(!p||!c)return false;
     panel=p;canvas=c;
     if(!doc.getElementById('k04x-hide-host')){
       const st=doc.createElement('style');st.id='k04x-hide-host';
       st.textContent=[
         'html,body{width:100%!important;height:100%!important;margin:0!important;overflow:hidden!important;background:#091a27!important;}',
         'html body *{visibility:hidden!important;pointer-events:none!important;}',
         'html body button,html body input,html body select,html body a,html body label,html body [role="button"]{display:none!important;pointer-events:none!important;}',
         'html body #reactor-3d-canvas-v0130{visibility:visible!important;pointer-events:auto!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;display:block!important;touch-action:none!important;}',
         'html body #reactor-3d-panel-v0130{display:block!important;overflow:visible!important;}'
       ].join('');
       doc.head.append(st);
     }
     // Hide the original app's toolbar DOM but keep its renderer, camera
     // and parent elements alive. This avoids nonfunctional nested controls.
     for(const el of doc.body.querySelectorAll('*')){
       if(el===canvas||el.contains(canvas))continue;
       el.style.setProperty('display','none','important');
       el.style.setProperty('pointer-events','none','important');
     }
     panel.classList.remove('hidden');
     phase='ready';return true;
   }catch(e){error=String(e);return false;}
 }
 function suspend(){
   if(!frame)return;
   if(visible)pauses++;
   frame.style.opacity='0';frame.style.pointerEvents='none';frame.style.display='none';
   if(panel)try{panel.classList.add('hidden')}catch(_){}
   visible=false;
 }
 function resume(){
   if(!frame||phase!=='ready')return;
   if(panel)try{panel.classList.remove('hidden')}catch(_){}
   const desk=document.getElementById('k04w-desk'),h=desk?.getBoundingClientRect().height||600;
   const top=h<450?66:85;
   frame.style.top=top+'px';frame.style.height='calc(100% - '+top+'px)';
   frame.style.display='block';frame.style.opacity='1';frame.style.pointerEvents='auto';
   const head=document.getElementById('k04w-title');
   if(head)head.textContent=say('Reaktorikammio · alkuperäinen 3D','Reactor chamber · original 3D');
   visible=true;
 }
 function tick(){
   if(!wanted()){suspend();return;}
   if(!frame){start();return;}
   if(phase==='loading'||phase==='ready-to-prepare'){
     if(prepare()){resume();return;}
     if(++tries>115){
       phase='failed';error=say('WebGL-pintanäkymä ei käynnistynyt. XYZ-viivamalli jää näkyviin.','WebGL view unavailable. The XYZ wire model remains visible.');
       suspend();
     }
     return;
   }
   if(phase==='ready')resume();
 }
 const timer=setInterval(tick,300);
 window.addEventListener('pagehide',()=>{suspend();clearInterval(timer)},{once:true});
 window.AstralK04X=Object.freeze({
   version:'K04X',status:()=>({phase,visible,starts,pauses,error,
     originalMeshCount:frame?.contentWindow?.AstralCutawayV1?.getStatus?.()?.meshes||0,
     originalTriangles:frame?.contentWindow?.AstralCutawayV1?.getStatus?.()?.triangleCount||0,
     glReady:!!frame?.contentWindow?.AstralCutawayV1?.getStatus?.()?.glReady})
 });
})();
