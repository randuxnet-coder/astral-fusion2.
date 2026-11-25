/* ASTRAL D16N — Taikurin apulaisen oikea jongleeraustemppu.
 * Add-on to D11 3D gravity trajectories, D16M articulated hands and the
 * one native animator clock. No saved XYZ changes or second renderer. */
(()=>{'use strict';
if(window.AstralAssistantJuggleD16N)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let installed=false,last=null;
const A=()=>window.AstralAnimator,J=()=>window.AstralJugglingD11,M=()=>window.AstralAssistantMotionD16M,B=()=>window.AstralAnimationBridge;
function feedback(message){
 for(const id of ['d16n-status','d16n-house-status']){
  const node=document.getElementById(id);if(node)node.textContent=message;
 }
}
function subject(){
 const list=B()?.entities?.()||[];
 return list.findLast?.(v=>v?.name==='Taikurin apulainen')||list.filter(v=>v.name==='Taikurin apulainen').at(-1)||null;
}
function templatesAvailable(){
 return J()?.templates?.().filter(v=>v.actor==='assistant')||[];
}
function status(){return{installed,last,actor:subject()?.id||null,juggling:J()?.status?.()||null,scene:A()?.scene?.()?.enabled||false,balls:J()?.balls?.().length||0}}
function perform(count=3){
 count=Math.max(1,Math.min(3,Math.floor(+count||3)));
 const target=subject(),board=window.AstralBoard3D?.getStatus?.();
 if(!target||!board?.active){
  feedback(tr('Lisää Taikurin apulainen 3D-työpöydälle ensin.','First add the assistant to the 3D workspace.'));
  return{ok:false,reason:'missing-assistant'};
 }
 if(!templatesAvailable().some(t=>t.id==='assistant-juggle-'+count)){
  feedback(tr('Jongleerausmoottoria ei löytynyt.','Juggling engine unavailable.'));
  return{ok:false,reason:'missing-skill'};
 }
 const anim=A();
 if(anim?.scene?.()?.playing)anim.play();
 J()?.stop?.();
 if(!anim?.scene?.()?.enabled)anim?.enter?.();
 B()?.selectActor?.(target.id);
 const pose=M()?.animateAssistant?.('juggle');
 if(!pose?.ok){feedback(tr('Animaatioraitaa ei voitu luoda.','Unable to create animation track.'));return{ok:false,reason:'pose',detail:pose}}
 if(!anim.scene()?.enabled)anim.enter?.();
 const did=J()?.start?.('assistant-juggle-'+count);
 if(!did){
  feedback(tr('Jongleerauksen käynnistys ei onnistunut.','Unable to start juggling.'));
  return{ok:false,reason:'start'};
 }
 window.AstralJuggleFocusD16ZF?.focus?.(target.id);
 last={ok:true,count,actorId:target.id,at:Date.now()};
 feedback(tr('Apulainen jongleeraa '+count+' pallolla. Heitto, kaari ja kiinniotto ovat 3D-liikkeitä.',
  'Assistant is juggling '+count+' ball(s). Toss, arc and catch use 3D motion.'));
 return last;
}
function stop(){
 J()?.stop?.();
 // Clear only the assistant's active gesture track after a manual stop.
 if(subject())try{M()?.animateAssistant?.('idle')}catch(_){}
 feedback(tr('Jongleeraus pysäytetty. Hahmo on edelleen muokattavissa.',
  'Juggling stopped. The character remains editable.'));
 return true;
}
function addButton(parent,id,title,action){
 const b=document.createElement('button');
 b.id=id;b.type='button';b.textContent=title;b.addEventListener('click',action);
 parent.append(b);return b;
}
function install(){
 if(installed)return true;
 const anchor=document.getElementById('d16m-card')||document.getElementById('d16l-card');
 if(!anchor)return false;
 const css=document.createElement('style');css.id='d16n-style';
 css.textContent='#d16n-card{border:1px solid #b89c63;border-radius:9px;background:#193b4e;padding:9px;margin:9px 0;color:#fff3d8}#d16n-card strong{font-size:14px}#d16n-card p{font:12px/1.5 system-ui}#d16n-card button,#d16n-house button{min-height:42px;margin:3px;padding:7px;border:1px solid #b99b6c;border-radius:7px;background:#31566f;color:#f9f0dd;font:600 12px system-ui;white-space:normal;max-width:100%}#d16n-status,#d16n-house-status{font:12px/1.5 system-ui;overflow-wrap:anywhere}#d16n-house{margin:8px 0;padding:7px;border:1px solid #b89b67;border-radius:8px}';
 document.head.append(css);
 const card=document.createElement('section');card.id='d16n-card';
 const title=document.createElement('strong');title.textContent=tr('🤹 Apulaisen jongleeraus · 3D','🤹 Assistant juggling · 3D');
 const description=document.createElement('p');description.textContent=tr(
  'Aloita yhdellä pallolla ja siirry kahteen tai kolmeen. Pallot lentävät painovoimakaarilla, ja apulaisen kädet tekevät heitto- ja kiinniottoliikkeet.',
  'Start with one ball and progress to two or three. Balls follow gravity arcs while the assistant performs throw and catch gestures.');
 const controls=document.createElement('div');
 for(const count of [1,2,3])addButton(controls,'d16n-juggle-'+count,tr('▶ '+count+' palloa','▶ '+count+' balls'),()=>perform(count));
 addButton(controls,'d16n-stop',tr('■ Lopeta jongleeraus','■ Stop juggling'),stop);
 const statusNode=document.createElement('p');statusNode.id='d16n-status';statusNode.setAttribute('aria-live','polite');
 card.append(title,description,controls,statusNode);
 anchor.insertAdjacentElement('afterend',card);
 const house=document.getElementById('d16k-card');
 if(house){
  const block=document.createElement('section');block.id='d16n-house';
  const caption=document.createElement('strong');caption.textContent=tr('Apulaisen temppu','Assistant trick');
  block.append(caption);
  addButton(block,'d16n-house-demo',tr('🤹 Jongleeraa 3 pallolla','🤹 Juggle 3 balls'),()=>perform(3));
  const hstatus=document.createElement('p');hstatus.id='d16n-house-status';block.append(hstatus);
  house.append(block);
 }
 installed=true;return true;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralAssistantJuggleD16N=Object.freeze({version:'D16N',perform,stop,status,install});
})();