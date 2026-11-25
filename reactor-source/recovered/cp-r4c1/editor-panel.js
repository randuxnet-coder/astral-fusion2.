/** ASTRAL CP-R4c1: one visible, collapsible editor tool layer.
 * UI-only extension; preserves the native B2/B6 geometry, controls and history.
 */
(()=>{'use strict';
 if(window.AstralCPR4c1Panel) return;
 let installed=false, compact=true, actions=0, canvasDismissals=0, lastReason='initial';
 const $=id=>document.getElementById(id);
 const visible=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';
 function setCompact(value,reason='user'){
   compact=!!value;lastReason=reason;
   document.body.classList.toggle('cp-r4c1-compact',compact);
   document.body.classList.toggle('cp-r4c1-expanded',!compact);
   const panel=$('astral-b6-panel'),toggle=$('cp-r4c1-editor-toggle');
   if(panel){panel.dataset.cpR4c1View=compact?'compact':'expanded';if(!compact)panel.scrollTop=0;}
   if(toggle){toggle.textContent=compact?'Avaa säädöt':'Pienennä';toggle.setAttribute('aria-expanded',String(!compact));toggle.setAttribute('aria-label',compact?'Avaa muokkaussäätimet':'Pienennä muokkaussäätimet');}
   // Synchronize B6's ORIGINAL fold state; native apply/undo remains intact.
   const native=$('astral-b6-fold'),nativeActions=$('astral-b6-actions');
   if(native&&nativeActions){if(compact&&!nativeActions.hidden)native.click();else if(!compact&&nativeActions.hidden)native.click();}
   return compact;
 }
 function panelTap(e){
   const target=e.target;if(!(target instanceof Element))return;
   if(!target.closest('#board-wrap,#astral-3d-canvas,#board-svg'))return;
   if(visible($('cp-r3-return-bar'))){const hide=[...$('cp-r3-return-bar').querySelectorAll('button')].find(b=>b.textContent.trim()==='Piilota');hide?.click();}
   if(visible($('cp-r2-inbox')))$('cp-r4b-inbox-dismiss')?.click();
   if(!compact){canvasDismissals++;setCompact(true,'canvas');}
   // Deliberately DON'T stop propagation or preventDefault: native selection,
   // gestures, object focus and camera still receive the exact pointer event.
 }
 function doNative(id){
   const target=$(id),status=$('cp-r4c1-quick-status');
   if(!visible($('astral-b6-panel'))){if(status)status.textContent='Avaa ensin Muokkaa';return;}
   if(!window.AstralB6Editor?.getStatus?.()?.selectedId){if(status)status.textContent='Valitse 3D-osa';return;}
   if(!target||target.disabled){if(status)status.textContent='Toiminto ei ole käytettävissä';return;}
   actions++;target.click();if(status)status.textContent='Muutos tehty · Kumoa käytettävissä';
 }
 function install(){
   if(installed)return true;
   const panel=$('astral-b6-panel'),head=$('astral-b6-head'),canvas=$('astral-3d-canvas');
   if(!panel||!head||!canvas||!$('astral-b6-fold')||!$('astral-b6-actions'))return false;
   installed=true;
   const style=document.createElement('style');style.id='cp-r4c1-panel-css';style.textContent=`
   /* Fixed compact control area. Keep original 3D canvas and scene unobstructed. */
   #stage #astral-b6-panel{max-height:min(39dvh,345px)!important;overflow-y:auto!important;overscroll-behavior:contain!important;box-sizing:border-box!important}
   #stage #astral-b6-head{position:sticky;top:-7px;z-index:3;background:#132b39;display:flex!important;flex-wrap:wrap;align-items:center;gap:5px;padding:2px 0 5px}
   #stage #astral-b6-head #astral-b6-fold{display:none!important}
   #stage #astral-b6-head #cp-r4b-mode-status{display:none!important}
   #stage #astral-b6-label{min-width:72px;flex:1 1 100px}
   #stage #cp-r4c1-editor-toggle{min-height:44px!important;min-width:99px!important;max-width:none!important;background:#1a7273;color:#fff;border:2px solid #a8ead1;border-radius:8px;padding:6px!important;font:650 13px system-ui!important;touch-action:manipulation}
   #stage #astral-b6-head #cp-r4b-return-trigger{min-height:44px!important;min-width:69px!important;font:600 12px system-ui!important}
   #stage #astral-b6-head #astral-b6-close{min-height:44px!important;min-width:44px!important}
   body.cp-r4c1-compact #stage #astral-b6-panel{max-height:135px!important;overflow:hidden!important}
   body.cp-r4c1-compact #stage #astral-b6-panel > :not(#astral-b6-head):not(#cp-r4c1-quick){display:none!important;pointer-events:none!important}
   #stage #cp-r4c1-quick{display:grid;grid-template-columns:56px repeat(4,minmax(0,1fr));gap:5px;align-items:center;margin-top:3px}
   #stage #cp-r4c1-quick button,#stage #cp-r4c1-quick select{display:block;min-width:0;width:100%;min-height:44px;border:1px solid #8bd4d0;border-radius:7px;background:#164456;color:#f7ffff;padding:3px;font:600 12px system-ui;touch-action:manipulation}
   #stage #cp-r4c1-quick select{font-size:13px}
   #stage #cp-r4c1-quick-status{position:absolute;left:-9999px}
   body.cp-r4c1-expanded #stage #cp-r4c1-quick{display:none!important}
   @media(max-width:360px){#stage #cp-r4c1-quick{grid-template-columns:46px repeat(4,minmax(0,1fr));gap:3px}#stage #astral-b6-label{min-width:48px}}
   `;document.head.append(style);
   const toggle=document.createElement('button');toggle.id='cp-r4c1-editor-toggle';toggle.type='button';toggle.setAttribute('aria-controls','astral-b6-panel');toggle.onclick=()=>setCompact(!compact,'button');
   head.insertBefore(toggle,$('astral-b6-close'));
   const quick=document.createElement('div');quick.id='cp-r4c1-quick';quick.setAttribute('aria-label','Nopeat 3D-muokkaussäätimet');
   const axis=document.createElement('select');axis.id='cp-r4c1-quick-axis';axis.setAttribute('aria-label','Siirron ja kierron akseli');
   for(const a of ['X','Y','Z']){const op=document.createElement('option');op.value=a;op.textContent=a;axis.append(op)}
   axis.onchange=()=>{for(const id of ['astral-b6-axis','cp-r4a-axis']){const native=$(id);if(native){native.value=axis.value;native.dispatchEvent(new Event('change',{bubbles:true}));}}};quick.append(axis);
   for(const [id,label,native]of [['move-minus','Siirrä −','astral-b6-move-minus'],['move-plus','Siirrä +','astral-b6-move-plus'],['turn-minus','Kierrä ↶','astral-b6-rotate-minus'],['turn-plus','Kierrä ↷','astral-b6-rotate-plus']]){
     const b=document.createElement('button');b.type='button';b.id='cp-r4c1-'+id;b.textContent=label;b.addEventListener('click',()=>doNative(native));quick.append(b);
   }
   const status=document.createElement('output');status.id='cp-r4c1-quick-status';status.setAttribute('aria-live','polite');quick.append(status);
   panel.insertBefore(quick,head.nextSibling);
   // The native B6 editor stops pointerdown at the window during grouped
   // manipulation. Observe pointerup in document capture so the tap reaches us
   // before the native canvas handler consumes its own completion event.
   document.addEventListener('pointerup',panelTap,true);
   document.addEventListener('astral:cp-r3-editor-imported',()=>setCompact(true,'import'));
   // Only collapse newly visible panel if previously closed. Never steal user expansion.
   const observer=new MutationObserver(()=>{if(!panel.hidden&&!panel.dataset.cpR4c1Seen){panel.dataset.cpR4c1Seen='1';setCompact(true,'opened')}if(panel.hidden)delete panel.dataset.cpR4c1Seen;});
   observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
   setCompact(true,'initialize');
   window.AstralCPR4c1Panel=Object.freeze({getStatus:()=>({installed,compact,actions,canvasDismissals,lastReason,oneCanvas:document.querySelectorAll('#astral-3d-canvas').length===1}),setCompact});
   return true;
 }
 if(!install()){let n=0;const timer=setInterval(()=>{if(install()||++n>100)clearInterval(timer)},100)}
})();