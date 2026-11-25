/* ASTRAL D16G: choose any animated 3D character or track the whole moving group.
   Uses the existing D14 3D follow camera and D16E presentation; no extra renderer. */
(()=>{'use strict';
if(window.AstralFollowD16G)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
let selected='',panelOpen=false,lastSelectionLabel='';
const view=()=>window.AstralViewModesD14A;
const animator=()=>window.AstralAnimator;
const camera=()=>window.AstralCameraControlsD08e;
const validTargets=()=>view()?.status?.()?.available||[];
function update(){
 const picker=document.getElementById('astral-d16g-list');
 const trigger=document.getElementById('astral-d16e-follow');
 if(!picker||!trigger)return;
 const targets=validTargets(),old=picker.value||selected;
 picker.replaceChildren();
 const hint=document.createElement('option');
 hint.value='';hint.textContent=tr('Valitse seurattava hahmo','Choose a character to follow');hint.disabled=true;
 picker.append(hint);
 if(targets.length){
  const all=document.createElement('option');all.value='__all__';
  all.textContent=tr('👥 Kaikki hahmot ('+targets.length+')','👥 All characters ('+targets.length+')');
  picker.append(all);
 }
 for(const actor of targets){
  const opt=document.createElement('option');opt.value=actor.id;opt.textContent=actor.label;
  picker.append(opt);
 }
 const stillValid=old==='__all__'&&targets.length||targets.some(x=>x.id===old);
 if(stillValid)picker.value=old;else picker.value='';
 if(picker.value==='')picker.selectedIndex=0;
 picker.disabled=!targets.length;
 if(selected&&!stillValid){selected='';lastSelectionLabel='';}
 if(!panelOpen)trigger.textContent=selected?tr('👁 ','👁 ')+lastSelectionLabel+' ▾':tr('👁 Seuraa ▾','👁 Follow ▾');
 trigger.setAttribute('aria-expanded',String(panelOpen));
}
function close(){
 panelOpen=false;
 const picker=document.getElementById('astral-d16g-list');
 if(picker)picker.hidden=true;
 update();
}
function open(){
 const picker=document.getElementById('astral-d16g-list');
 if(!picker)return false;
 if(panelOpen){close();return true;}
 panelOpen=true;picker.hidden=false;update();
 const actors=validTargets();
 if(!actors.length){
  const status=document.getElementById('astral-d16e-message');
  if(status){status.textContent=tr('Avaa ensin kohtaus, jossa on hahmoja.','Open a scene with characters first.');status.hidden=false;}
  return false;
 }
 try{if(typeof picker.showPicker==='function')picker.showPicker();else picker.focus();}catch(_){picker.focus();}
 return true;
}
function follow(id){
 const actors=validTargets();
 if(!(id==='__all__'&&actors.length||actors.some(e=>e.id===id)))return false;
 if(!view()?.choose?.(id))return false;
 if(view()?.setMode?.('follow')===false)return false;
 camera()?.enable?.(true);
 selected=id;
 lastSelectionLabel=id==='__all__'?tr('Kaikki hahmot','All characters'):
  actors.find(a=>a.id===id)?.label||tr('Hahmo','Character');
 close();
 return true;
}
function init(){
 const old=document.getElementById('astral-d16e-follow'),row=document.getElementById('astral-d16e-movement');
 const mini=document.getElementById('astral-d16d-mini');
 if(!old||!row||!mini||document.getElementById('astral-d16g-list'))return false;
 // Replace just the button, not the camera: removes D16E's implicit "first actor" action.
 const button=old.cloneNode(true);old.replaceWith(button);
 button.type='button';button.setAttribute('aria-haspopup','listbox');
 button.setAttribute('aria-controls','astral-d16g-list');
 button.addEventListener('click',open);
 const select=document.createElement('select');
 select.id='astral-d16g-list';select.hidden=true;
 select.setAttribute('aria-label',tr('Seuraa liikkuvaa hahmoa tai kaikkia hahmoja','Follow a moving character or all characters'));
 select.addEventListener('change',()=>{
  const id=select.value;
  if(!follow(id)){
   const msg=document.getElementById('astral-d16e-message');
   if(msg){msg.hidden=false;msg.textContent=tr('Hahmoa ei voitu seurata.','Unable to follow the selected character.');}
  }
 });
 select.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 const style=document.createElement('style');style.id='astral-d16g-style';
 style.textContent='#astral-d16g-list{box-sizing:border-box;width:100%;min-height:42px;border:1px solid #debd7d;border-radius:8px;background:#1b3d55;color:#fff1d2;padding:7px;font:600 14px system-ui}#astral-d16g-list[hidden]{display:none!important}#astral-d16e-follow{max-width:142px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px!important}@media(max-width:380px){#astral-d16e-follow{max-width:119px}}';
 document.head.append(style);mini.append(select);
 const scenes=document.getElementById('astral-d16e-scene');
 scenes?.addEventListener('change',()=>{
  selected='';lastSelectionLabel='';close();
 });
 document.getElementById('astral-d16e-free')?.addEventListener('click',()=>{
  // Choosing Free 3D releases the follow camera, without deleting target preference.
  close();
 });
 document.getElementById('astral-d16d-edit')?.addEventListener('click',close);
 update();return true;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.AstralFollowD16G=Object.freeze({
 version:'D16G',open,close,follow,
 available:()=>[{id:'__all__',label:tr('Kaikki hahmot','All characters')},...validTargets()].filter(x=>x.id!=='__all__'||validTargets().length),
 status:()=>({selected,panelOpen,available:validTargets().length,mode:view()?.mode?.()||null}),
 refresh:update
});
})();