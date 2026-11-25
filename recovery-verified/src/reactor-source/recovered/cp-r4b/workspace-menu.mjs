/** Astral CP-R4b: one active editing surface at a time.
 * Binds existing CP-R2 import, B6 modify and CP-R3 return panels without
 * creating a new scene, loading a browser tab or changing physics/geometry.
 */
(()=>{'use strict';
 const ticket=new URLSearchParams(location.search).get('astral-transfer');if(!ticket)return;
 if(window.AstralCPR4BMenus)return;
 let installed=false,mode='waiting',scheduled=false,importInfoRequested=false,changes=0;
 const old=new Map();
 const by=id=>document.getElementById(id);
 function touched(el,lock){
  if(!el)return;
  if(lock){if(!old.has(el))old.set(el,{inert:!!el.inert,aria:el.getAttribute('aria-hidden')});
   el.inert=true;el.setAttribute('aria-hidden','true');
  }else if(old.has(el)){const s=old.get(el);el.inert=s.inert;
   if(s.aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',s.aria);
   old.delete(el);
  }
 }
 function imported(){try{return !!window.AstralB2Bridge?.exportProject?.().scene.objects.some(o=>o.reactorCopy?.ticketId===ticket)}catch{return false}}
 function visible(el){return !!(el?.isConnected&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden')}
 function render(){scheduled=false;
  const inbox=by('cp-r2-inbox'),returnPanel=by('cp-r3-return-bar'),b6=by('astral-b6-panel');
  if(!inbox||!returnPanel||!b6)return;
  const haveCopy=imported();
  if(haveCopy&&!importInfoRequested&&inbox.style.display!=='none')inbox.style.display='none';
  if(!haveCopy)importInfoRequested=false;
  const returnOpen=visible(returnPanel);
  if(returnOpen&&importInfoRequested){importInfoRequested=false;inbox.style.display='none'}
  let next=returnOpen?'return':(visible(inbox)?'import':'edit');
  if(next!==mode){changes++;mode=next}
  document.body.dataset.cpR4bMenuMode=mode;
  document.body.classList.toggle('cp-r4b-overlay-active',mode!=='edit');
  // The native file/draw/modify dock is not operable through an overlay.
  for(const id of ['cz-dock','cz-top','cz-panel','sheet'])touched(by(id),mode!=='edit');
  // Native B6 remains interactive only when editing (return controller also
  // protects it itself; restore its original states on every transition).
  // CP-R3 owns B6 inertness while returning; never overwrite its snapshot.
  touched(b6,mode==='import');
  const nativeTrigger=by('cp-r3-return-open');
  if(nativeTrigger)nativeTrigger.setAttribute('aria-hidden','true');
  const status=by('cp-r4b-mode-status');if(status)status.textContent=mode==='return'?'Huoltopalautus':'edit'===mode?'Muokkaa 3D-osaa':'Tuonnin tiedot';
  const imp=by('cp-r4b-inbox-open');if(imp)imp.hidden=!haveCopy||!inbox.isConnected||mode==='return';
 }
 function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(render)}
 function install(){if(installed)return true;
  const head=by('astral-b6-head'),group=by('cp-r3j-group-status'),inbox=by('cp-r2-inbox');
  if(!head||!group||!inbox||!by('cp-r3-return-bar')||!by('cp-r3-return-open'))return false;
  installed=true;
  const css=document.createElement('style');css.id='cp-r4b-style';css.textContent=`
  body.cp-r4b-overlay-active #stage #cz-dock,body.cp-r4b-overlay-active #stage #cz-top,
  body.cp-r4b-overlay-active #stage #cz-panel,body.cp-r4b-overlay-active #stage #sheet{
   visibility:hidden!important;pointer-events:none!important;
  }
  body.cp-r4b-overlay-active #stage #astral-b6-panel{visibility:hidden!important;pointer-events:none!important;}
  /* No floating return pill on top of model/controls: return is available in the B6 header. */
  body.cp-r4b-ready #cp-r3-return-open{display:none!important;pointer-events:none!important;}
  #cp-r4b-return-trigger,#cp-r4b-inbox-open{min-height:40px;border-radius:7px;border:1px solid #8bdfd8;
    color:#f5ffff;background:#19606b;font:600 12px/1.2 system-ui;padding:5px 8px;touch-action:manipulation;}
  #cp-r4b-inbox-open{margin:5px 0 0;width:100%;}
  #cp-r4b-mode-status{font:11px/1.3 system-ui;color:#b6e8e0;}
  `;document.head.append(css);document.body.classList.add('cp-r4b-ready');
  const returnBtn=document.createElement('button');returnBtn.type='button';returnBtn.id='cp-r4b-return-trigger';returnBtn.textContent='Huoltoon';
  returnBtn.setAttribute('aria-label','Avaa huoltopalautuksen työkalu');head.append(returnBtn);
  returnBtn.onclick=()=>{
   const native=by('cp-r3-return-open');if(native&&native.style.display!=='none')native.click();
   else{
    const panel=by('cp-r3-return-bar');
    if(panel?.style.display==='block')return;
    // In a collapsed return state the native button is sometimes hidden by
    // another workflow. Never simulate success; surface a clear hint instead.
    const s=by('cp-r4b-mode-status');if(s)s.textContent='Huoltopalautus ei ole vielä valmis. Valitse tuotu osa.';
   }
   schedule();
  };
  const dismiss=document.createElement('button');dismiss.type='button';dismiss.id='cp-r4b-inbox-dismiss';
  dismiss.textContent='Sulje tiedot ja jatka muokkausta';
  dismiss.style.cssText='display:block;margin-top:8px;width:100%;min-height:44px;background:#206775;color:white;border:1px solid #b0e5da;border-radius:7px';
  dismiss.onclick=()=>{importInfoRequested=false;inbox.style.display='none';schedule()};inbox.append(dismiss);
  const infoBtn=document.createElement('button');infoBtn.type='button';infoBtn.id='cp-r4b-inbox-open';
  infoBtn.textContent='Tuonnin tiedot ja JSON-varakopio';group.append(infoBtn);
  infoBtn.onclick=()=>{
   if(visible(by('cp-r3-return-bar')))return;
   importInfoRequested=!importInfoRequested;
   inbox.style.display=importInfoRequested?'block':'none';schedule();
  };
  const modeStatus=document.createElement('small');modeStatus.id='cp-r4b-mode-status';modeStatus.setAttribute('role','status');head.append(modeStatus);
  document.addEventListener('astral:cp-r3-editor-imported',()=>{importInfoRequested=false;schedule()});
  const observer=new MutationObserver(()=>schedule());
  // Watch only the relevant panel attribute changes, not our status text.
  const observeNode=x=>{if(x&&!x.dataset.cpR4bWatching){x.dataset.cpR4bWatching='1';observer.observe(x,{attributes:true,attributeFilter:['style','hidden','class']})}};
  for(const id of ['cp-r2-inbox','cp-r3-return-bar','astral-b6-panel'])observeNode(by(id));
  // On import acknowledgement the source panel text changes without a style
  // change; the explicit import event above handles that transition.
  schedule();return true;
 }
 if(!install()){
  let attempts=0;const timer=setInterval(()=>{attempts++;if(install()||attempts>40)clearInterval(timer)},100);
 }
 window.AstralCPR4BMenus=Object.freeze({getStatus:()=>({installed,mode,changes,imported:imported(),oneNativeCanvas:document.querySelectorAll('#astral-3d-canvas').length===1,geometryWrites:0,solverWrites:0})});
})();