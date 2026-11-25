/* CP-R3j compatibility: stable source module and original installer API preserved. */
/* CP-R4a: reliable rigid rotation in ONE native B6 editor. */
/** CP-R3k — keep the entire imported CP209 maintenance part rigid in normal B6 edits.
 * Native B6 edit controls remain the buttons; this module intercepts only the
 * reactor-copy operations, never changes legacy non-reactor projects.
 */
import {sourceGroup,rigidEdit,groupPivot} from './group-edit-core.mjs';
const ops={'astral-b6-move-minus':['translate',-1], 'astral-b6-move-plus':['translate',1],
 'astral-b6-rotate-minus':['rotate',-1],'astral-b6-rotate-plus':['rotate',1],
 'astral-b6-scale-minus':['scale',-.1],'astral-b6-scale-plus':['scale',.1],
 'astral-b6-delete':['delete',0]};
(()=>{'use strict';
 const ticket=new URLSearchParams(location.search).get('astral-transfer');if(!ticket)return;
 let precision=false,confirmPrecision=false,installed=false,groupId=null,transactions=0,errors=0,rotations=0,blockedDrags=0;
 const current=()=>window.AstralB2Bridge?.exportProject?.();
 const selected=()=>window.AstralB6Editor?.getStatus?.().selectedId;
 function install(){
  if(installed)return true;
  const header=document.getElementById('astral-b6-head'),label=document.getElementById('astral-b6-label');
  if(!header||!label||!window.AstralB2Bridge?.replaceB5Project||!window.AstralB6Editor?.getStatus)return false;
  installed=true;
  const info=document.createElement('div');info.id='cp-r3j-group-status';info.setAttribute('role','status');
  info.style.cssText='display:none;margin:6px 0 3px;padding:6px;border:1px solid #6bbfc2;border-radius:7px;'+
   'background:#174b54;color:#e9ffff;font:12px/1.35 system-ui';
  const desc=document.createElement('span');desc.id='cp-r3j-group-label';
  const toggle=document.createElement('button');toggle.type='button';toggle.id='cp-r3j-precision';
  toggle.style.cssText='display:block;min-height:39px;margin:6px 0 0;padding:5px 9px;border-radius:6px;'+
   'border:1px solid #a7e9e3;color:#fff;background:#206172;font:600 12px system-ui';
  info.append(desc,toggle);header.insertAdjacentElement('afterend',info);
  // CP-R4a: compact dedicated rotation controls; no new renderer or shadow scene.
  const rotBar=document.createElement('div');rotBar.id='cp-r4a-rotation-bar';
  rotBar.style.cssText='margin-top:5px;padding:7px;border:1px solid #65b9b8;border-radius:7px;background:#123948;display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px';
  const heading=document.createElement('strong');heading.textContent='Kierrä koko huolto-osaa';
  heading.style.cssText='grid-column:1/-1;font:600 13px system-ui;color:#eaffff';rotBar.append(heading);
  const axes=document.createElement('select');axes.id='cp-r4a-axis';axes.setAttribute('aria-label','Kierron akseli');
  axes.style.cssText='min-height:44px;background:#25465d;color:white;border:1px solid #72c8cc;border-radius:6px';
  for(const a of ['X','Y','Z']){const opt=document.createElement('option');opt.value=a;opt.textContent='Akseli '+a;axes.append(opt)}rotBar.append(axes);
  const step=document.createElement('select');step.id='cp-r4a-angle';step.setAttribute('aria-label','Kiertokulma');
  step.style.cssText=axes.style.cssText;
  for(const a of [5,15,45,90]){const opt=document.createElement('option');opt.value=String(a);opt.textContent=a+'°';step.append(opt)}
  step.value='15';rotBar.append(step);
  const note=document.createElement('span');note.textContent='Keskipiste: koko osan XYZ-pisteiden keskiarvo';
  note.style.cssText='grid-column:1/-1;font:11px/1.35 system-ui;color:#b8d7df';rotBar.append(note);
  const make=(id,text)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;
    b.style.cssText='min-height:44px;border-radius:7px;border:1px solid #9edbd7;background:#19616d;color:white;font:600 13px system-ui';return b};
  const minus=make('cp-r4a-turn-minus','↶ Kierrä −'),plus=make('cp-r4a-turn-plus','↷ Kierrä +');
  minus.style.gridColumn='1/2';plus.style.gridColumn='2/4';rotBar.append(minus,plus);info.append(rotBar);

  const warning=document.createElement('div');warning.id='cp-r3j-group-warning';warning.setAttribute('role','status');
  warning.style.cssText='color:#ffdf95;font:12px/1.4 system-ui;margin-top:4px';info.append(warning);
  function showGroup(){
   const id=selected();groupId=null;
   if(!id){info.style.display='none';return}
   let g;try{g=sourceGroup(current(),id)}catch{info.style.display='none';return}
   if(g.ticketId!==ticket){info.style.display='none';return}
   groupId=id;info.style.display='block';rotBar.style.display=precision?'none':'grid';
   desc.textContent=precision?'Tarkkuustila: vain valittu osaverkon pala liikkuu.':
    'Yhteismuokkaus: koko '+g.partId+' · '+g.chunks+' osaverkkoa ('+g.meshes+' alkuperäistä verkkoa) liikkuu yhdessä.';
   toggle.textContent=precision?'Palaa koko osan yhteismuokkaukseen':
     (confirmPrecision?'Vahvista: avaa yksittäisen palan muokkaus':'Lisäasetus: muokkaa yksittäistä verkkopalaa');
  }
  toggle.onclick=()=>{
   if(precision){precision=false;confirmPrecision=false;warning.textContent='Koko huollettava osa liikkuu taas yhtenä.';}
   else if(!confirmPrecision){confirmPrecision=true;warning.textContent='Yksittäisten osaverkon palojen liike voi rikkoa renkaita. Paina Vahvista vain, jos haluat muokata verkon rakennetta.';}
   else{precision=true;confirmPrecision=false;warning.textContent='TARKKUUSTILA: vain valittu kolmioverkon pala liikkuu. Kokeile tarvittaessa kumoamista.';}
   showGroup();
  };
  function commitRotate(sign){
   const id=selected();if(!id||precision)return;
   try{
    const group=sourceGroup(current(),id);if(group.ticketId!==ticket)return;
    const degrees=Number(step.value),axis=axes.value;
    const updated=rigidEdit(current(),id,'rotate',{axis,radians:sign*degrees*Math.PI/180});
    window.AstralB2Bridge.replaceB5Project(updated.project);
    window.AstralBoard3D?.requestB6Render?.();
    transactions++;rotations++;
    warning.textContent='Koko '+group.partId+' kierretty '+(sign<0?'−':'+')+degrees+'° akselilla '+axis+ '. '+
      group.chunks+' osaverkkoa mukana, yksi kumoamisvaihe.';
   }catch(err){errors++;warning.textContent='Kierron tarkistus esti muutoksen: '+String(err?.message||err)}
  }
  minus.onclick=()=>commitRotate(-1);plus.onclick=()=>commitRotate(1);
  // Native B6 pointer dragging edits only one mesh chunk. Prevent it while in
  // whole-part mode. Taps may still pick the initial object when none selected.
  const preventChunkDrag=(e)=>{
   if(precision||!selected())return;
   if(!e.target?.closest?.('#astral-3d-canvas, #board-svg'))return;
   try{if(sourceGroup(current(),selected()).ticketId!==ticket)return;}catch{return}
   e.preventDefault();e.stopImmediatePropagation();blockedDrags++;
   warning.textContent='Koko osa pysyy yhtenäisenä. Kierrä ja siirrä sitä työkaluilla; kameran ohjaus on käytettävissä muokkaustilan ulkopuolella.';
  };
  window.addEventListener('pointerdown',preventChunkDrag,true);
  function execute(e){
   const target=e.target?.closest?.('button[id]');if(!target||!ops[target.id]||precision)return;
   const id=selected();if(!id)return;
   let g;try{g=sourceGroup(current(),id)}catch{return}
   if(g.ticketId!==ticket)return;
   // Stop B6's original per-chunk edit before it can split this imported mesh.
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   const [op,sign]=ops[target.id];
   if(op==='delete'){warning.textContent='Poistaminen edellyttää erillistä tarkkuustilaa.';return}
   const axis=document.getElementById('astral-b6-axis')?.value||'X';
   const step=Number(document.getElementById('astral-b6-step')?.value||'0.1');
   const arg=op==='translate'?{axis,amount:sign*step}:op==='rotate'?{axis,radians:sign*Math.PI/12}:{factor:1+sign};
   try{
    const updated=rigidEdit(current(),id,op,arg);
    window.AstralB2Bridge.replaceB5Project(updated.project);
    window.AstralBoard3D?.requestB6Render?.();
    transactions++;if(op==='rotate')rotations++;warning.textContent='Koko huolto-osa muokattu yhdessä · '+updated.group.chunks+' osaverkkoa. Kumoa toimii normaalisti.';
   }catch(err){errors++;warning.textContent='Yhteismuokkaus estetty: '+String(err?.message||err)}
  }
  document.addEventListener('click',execute,true);
  const observer=new MutationObserver(showGroup);observer.observe(label,{childList:true,characterData:true,subtree:true});
  document.addEventListener('astral:b4edit',showGroup);
  document.addEventListener('astral:cp-r3-editor-imported',()=>{precision=false;confirmPrecision=false;queueMicrotask(showGroup)});
  document.addEventListener('pointerup',()=>queueMicrotask(showGroup),true);
  showGroup();
  window.AstralCPR3JGroup=Object.freeze({getStatus:()=>({installed,precision,transactions,rotations,blockedDrags,errors,groupId,pivot:groupId?groupPivot(current(),groupId):null})});
  return true;
 }
 if(!install()){
  let tries=0;const timer=setInterval(()=>{tries++;if(install()||tries>40)clearInterval(timer)},150);
 }
})();