/* Astral D16W: authentic editable XYZ finger segments and hand grip presets.
   Reuses the same entity, joints, sockets, timeline, canvas and project save. */
(()=>{'use strict';
if(window.AstralMagicianHandsD16W)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const F=['peukalo','etusormi','keskisormi','nimetön','pikkusormi'];
const SIDES=['Oikea','Vasen'];
const B=()=>window.AstralAnimationBridge;
const A=()=>window.AstralAnimator;
const P=()=>window.AstralMagicianD16V;
let installed=false,root=null,hand=null,finger=null,joint=null,bend=null,status=null,picking=false,observer=null;
const mean=arr=>arr.reduce((s,p)=>s.map((v,i)=>v+p[i]),[0,0,0]).map(v=>v/arr.length);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
function name(side,f,index){return 'Taikurin '+side+' '+f+' nivel '+index+' · D16W'}
function matching(parts,side,f,k){return parts.find(p=>p.name===name(side,f,k))}
function fingers(parts){
 const output=[];
 if(!Array.isArray(parts))return output;
 for(const side of SIDES){
  const palm=parts.find(p=>p.name===side+' kämmen');
  if(!palm?.points?.length||!palm.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))continue;
  const c=mean(palm.points),sign=side==='Oikea'?1:-1;
  for(let f=0;f<F.length;f++){
   const thumb=f===0,offset=thumb?-.048:(f-2.45)*.037;
   let start=add(c,[offset,-.055,.043]);
   for(let j=1;j<=3;j++){
    const step=(thumb?.027:f===4?.022:.027)*(j===3?.85:1);
    const end=add(start,[thumb?sign*.015:0,-step,thumb?.011:.014]);
    output.push({name:name(side,F[f],j),points:[start.slice(),end.slice()],edges:[[0,1]],shape:'line',width:.012,color:'#ffe5cb'});
    start=end;
   }
  }
 }
 return output;
}
function rotate(p,pivot,degrees){
 const delta=p.map((v,i)=>v-pivot[i]),a=-degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return [p[0],pivot[1]+delta[1]*c-delta[2]*s,pivot[2]+delta[1]*s+delta[2]*c].map(v=>+v.toFixed(8));
}
function bendParts(parts,side,f,k,delta){
 if(!Number.isFinite(delta)||Math.abs(delta)<1e-9)return false;
 const at=matching(parts,side,f,k);if(!at?.points?.[0])return false;
 const pivot=at.points[0];
 for(let j=k;j<=3;j++){
  const p=matching(parts,side,f,j);if(p)p.points=p.points.map(pt=>rotate(pt,pivot,delta));
 }
 return true;
}
function pose(parts,entry,sec){
 if(!Array.isArray(parts)||!Number.isFinite(sec)||!parts.some(p=>p.name==='Taikurin pää'))return false;
 const clip=entry?.clip||'idle';
 if(clip!=='grasp'&&clip!=='juggle'&&clip!=='point')return false;
 const pulse=clip==='grasp'?Math.max(0,Math.min(1,sec*1.65)):clip==='point'?.42:.44+.28*Math.sin(sec*2*Math.PI/1.27);
 for(const side of SIDES){
  for(const f of F){
   const factor=clip==='point'&&side==='Oikea'&&f==='etusormi'?.03:pulse;
   bendParts(parts,side,f,1,16*factor);
   bendParts(parts,side,f,2,13*factor);
   bendParts(parts,side,f,3,9*factor);
  }
 }
 return true;
}
function polygons(parts){
 if(!Array.isArray(parts))return [];
 const out=[],co=[.97,.83,.68],shine=[1,.91,.77];
 for(const p of parts){
  if(!/^Taikurin (Oikea|Vasen) (peukalo|etusormi|keskisormi|nimetön|pikkusormi) nivel [1-3] · D16W$/.test(p.name||''))continue;
  if(p.points?.length!==2||!p.points.every(v=>v.length===3&&v.every(Number.isFinite)))continue;
  const a=p.points[0],b=p.points[1],rad=.008;
  const q1=[a[0]-rad,a[1],a[2]],q2=[a[0]+rad,a[1],a[2]],q3=[b[0]-rad,b[1],b[2]],q4=[b[0]+rad,b[1],b[2]];
  const q5=[a[0],a[1],a[2]-rad],q6=[a[0],a[1],a[2]+rad],q7=[b[0],b[1],b[2]-rad],q8=[b[0],b[1],b[2]+rad];
  out.push({v:[q1,q2,q3],c:co,a:1},{v:[q2,q3,q4],c:co,a:1},{v:[q5,q6,q7],c:shine,a:1},{v:[q6,q7,q8],c:shine,a:1});
 }
 return out;
}
function getActor(){
 const actors=A()?.magicActors?.()||{};
 return actors.magician||A()?.scene?.()?.entries?.find(e=>B()?.resolve(e.id)?.name==='Taikuri'||B()?.resolve(e.id)?.name==='Magician')||null;
}
function ready(){
 const init=P()?.setup?.();
 if(!init?.ok)return{ok:false,reason:init?.reason||'magician'};
 const actor=getActor();
 if(!actor)return{ok:false,reason:'missing-actor'};
 const upgrade=B()?.d16wUpgrade?.(actor.id);
 if(!upgrade?.ok)return upgrade||{ok:false,reason:'missing-upgrade'};
 return{ok:true,actor:actor.id,added:upgrade.added};
}
function applyJoint(side,f,k,value){
 const r=ready();if(!r.ok)return r;
 return B()?.d16wBend?.(r.actor,side,f,k,value)||{ok:false,reason:'bridge'};
}
function applyGrip(side,strength){
 const r=ready();if(!r.ok)return r;
 return B()?.d16wGrip?.(r.actor,side,strength)||{ok:false,reason:'bridge'};
}
function say(text){if(status)status.textContent=text}
function withResult(label,fn){
 let res;try{res=fn()}catch(e){res={ok:false,reason:String(e.message||e)}}
 say(res?.ok?label+' ✓':tr('Ei onnistunut: ','Failed: ')+(res?.reason||'?'));
 return res;
}
function makeBtn(fi,en,fn){
 const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.addEventListener('click',fn);return b;
}
function install(){
 if(installed)return true;
 const parent=document.getElementById('astral-d16v');
 if(!parent)return false;
 const css=document.createElement('style');css.id='astral-d16w-css';
 css.textContent='#astral-d16w{border-top:1px solid #bba578;margin-top:10px;padding-top:9px;font:12px system-ui;color:#ffe5b4}#astral-d16w strong{display:block;margin-bottom:7px}#astral-d16w .d16w-cols{display:grid;grid-template-columns:1fr 1fr;gap:5px}#astral-d16w button{min-height:40px;padding:5px 7px;border:1px solid #c5a46b;background:#39516c;color:white;border-radius:7px;font:650 11px system-ui;white-space:normal}#astral-d16w label{display:block;margin-top:8px}#astral-d16w select{width:100%;min-height:40px;background:#f7f0e4;color:#253544;border-radius:7px;padding:5px;box-sizing:border-box}#astral-d16w input[type=range]{width:100%;min-height:29px}#astral-d16w-status{display:block;margin-top:7px;color:#f1d594;overflow-wrap:anywhere}';
 document.head.append(css);
 root=document.createElement('section');root.id='astral-d16w';
 const title=document.createElement('strong');title.textContent=tr('✋ Sorminivelet ja esineotteet','✋ Finger joints and object grips');
 const row=document.createElement('div');row.className='d16w-cols';
 row.append(makeBtn('Lisää oikeat sorminivelet','Add real finger joints',()=>withResult(tr('Sorminivelet valmiina','Finger joints ready'),ready)));
 row.append(makeBtn('Valitse sormi 3D:stä','Pick finger in 3D',()=>{
  const canvas=document.getElementById('astral-3d-canvas'),r=ready();
  if(!r.ok||!canvas){say(tr('Avaa taikuri 3D-tilaan.','Open magician in 3D.'));return;}
  if(picking)return;
  picking=true;say(tr('Kosketa sormen niveltä 3D-näkymässä.','Tap a finger joint in 3D.'));
  canvas.addEventListener('pointerdown',event=>{
   picking=false;
   const pick=B()?.partPickAt?.(r.actor,event.clientX,event.clientY,30);
   const match=pick?.name?.match(/^Taikurin (Oikea|Vasen) (peukalo|etusormi|keskisormi|nimetön|pikkusormi) nivel ([1-3]) · D16W$/);
   if(match){
    hand.value=match[1];finger.value=match[2];joint.value=match[3];
    say(tr('Valittu: ','Selected: ')+match[0]);event.preventDefault();event.stopImmediatePropagation();
   }else say(tr('Sorminiveltä ei löytynyt. Valitse luettelosta.','No finger found. Choose from list.'));
  },{once:true,capture:true});
 }));
 const getSelect=(name,opts)=>{
  const wrap=document.createElement('label');wrap.textContent=name;
  const sel=document.createElement('select');
  for(const [value,label] of opts){const o=document.createElement('option');o.value=value;o.textContent=label;sel.append(o);}
  wrap.append(sel);return{wrap,sel};
 };
 const h=getSelect(tr('Käsi','Hand'),SIDES.map(s=>[s,s]));hand=h.sel;
 const f=getSelect(tr('Sormi','Finger'),F.map(s=>[s,s]));finger=f.sel;
 const j=getSelect(tr('Nivel','Joint'),[1,2,3].map(k=>[String(k),tr('Nivel ','Joint ')+k]));joint=j.sel;
 const label=document.createElement('label');label.textContent=tr('Sormen koukistus (0–75°)','Finger bend (0–75°)');
 bend=document.createElement('input');bend.type='range';bend.min=0;bend.max=75;bend.step=5;bend.value=0;
 const counter=document.createElement('span');counter.textContent='0°';
 bend.addEventListener('change',()=>withResult(tr('Nivel asetettu','Joint set'),()=>applyJoint(hand.value,finger.value,Number(joint.value),Number(bend.value))));
 bend.addEventListener('input',()=>{counter.textContent=bend.value+'°'});
 const row2=document.createElement('div');row2.className='d16w-cols';
 row2.append(
  makeBtn('Avaa käsi','Open hand',()=>withResult(tr('Käsi avattu','Hand opened'),()=>applyGrip(hand.value,0))),
  makeBtn('Tartu esineeseen','Grip object',()=>withResult(tr('Sormet koukistettu','Fingers curled'),()=>applyGrip(hand.value,65))),
  makeBtn('Pidä hattua','Hold hat',()=>withResult(tr('Hattu ja ote','Hat and grip'),()=>{const grip=applyGrip('Vasen',65);if(!grip.ok)return grip;return P()?.prop?.('hatHand')})),
  makeBtn('Päästä irti','Release grip',()=>withResult(tr('Ote vapautettu','Grip released'),()=>applyGrip(hand.value,0)))
 );
 status=document.createElement('span');status.id='astral-d16w-status';status.setAttribute('role','status');status.textContent=tr('Valitse sormi tai käytä valmista otetta.','Select a finger or use a grip preset.');
 root.append(title,row,h.wrap,f.wrap,j.wrap,label,bend,counter,row2,status);
 const report=parent.querySelector('#astral-d16v-report');
 if(report)parent.insertBefore(root,report);else parent.append(root);
 installed=true;return true;
}
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{if(install()){observer.disconnect();observer=null}});
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralMagicianHandsD16W=Object.freeze({version:'D16W',fingers,pose,polygons,ready,applyJoint,applyGrip,install,status:()=>({installed,picking})});
})();