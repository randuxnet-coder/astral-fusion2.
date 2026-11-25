/* ASTRAL D16M — animated editable assistant, 39 XYZ joints + grasp/door socket */
(()=>{'use strict';
if(window.AstralAssistantMotionD16M)return;
const en=document.documentElement.lang==='en',tr=(a,b)=>en?b:a;
const labels={neck:'Kaula',shoulderL:'Vasen olkapää',elbowL:'Vasen kyynärpää',wristL:'Vasen ranne',shoulderR:'Oikea olkapää',elbowR:'Oikea kyynärpää',wristR:'Oikea ranne',hipL:'Vasen lonkka',kneeL:'Vasen polvi',hipR:'Oikea lonkka',kneeR:'Oikea polvi'};
const fingers=['etusormi','keskisormi','nimetön','pikkusormi','peukalo'];
const JOINTS=Object.keys(labels),limits={neck:35,shoulderL:155,shoulderR:155,elbowL:125,elbowR:125,wristL:75,wristR:75,hipL:65,hipR:65,kneeL:115,kneeR:115};
for(const side of ['L','R'])for(const finger of fingers)for(let k=1;k<=(finger==='peukalo'?2:3);k++){
 const id=side+'.'+finger+'.'+k;JOINTS.push(id);limits[id]=95;labels[id]=(side==='L'?'Vasen ':'Oikea ')+finger+' '+k;
}
const B=()=>window.AstralAnimationBridge,A=()=>window.AstralAnimator;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),len=x=>Math.hypot(...x);
const norm=x=>{const m=len(x);return m>1e-9?x.map(v=>v/m):null};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mean=(points,from=0,count=points.length-from)=>{if(!points?.length||count<=0)return null;return[0,1,2].map(i=>points.slice(from,from+count).reduce((s,p)=>s+p[i],0)/count)};
const end=(p,cap)=>p?.points?.length?mean(p.points,cap?Math.floor(p.points.length/2):0,Math.floor(p.points.length/2)):null;
const find=(parts,n)=>parts.find(p=>p.name===n+' · D16L');
function rot(p,pivot,axis,deg){
 const n=norm(axis),v=sub(p,pivot),c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180),k=cross(n,v),dot=n.reduce((a,x,i)=>a+x*v[i],0);
 return add(pivot,v.map((x,i)=>+(x*c+k[i]*s+n[i]*dot*(1-c)).toFixed(7)));
}
function rotate(parts,match,pivot,axis,deg){
 if(!pivot||!Number.isFinite(deg))return 0;
 let n=0;for(const p of parts)if(match(p.name||'')){p.points=p.points.map(pt=>rot(pt,pivot,axis,deg));n++}return n;
}
const human=parts=>parts?.some(p=>p.actorName==='Taikurin apulainen');
const door=parts=>parts?.some(p=>p.actorName==='Taikurin ovi');
function rotateJoint(parts,id,delta){
 if(!human(parts)||!Object.prototype.hasOwnProperty.call(limits,id)||!Number.isFinite(delta)||Math.abs(delta)>170)return{ok:false,reason:'joint'};
 if(Math.abs(delta)<1e-9)return{ok:true,count:0};
 let pivot,match,axis=[1,0,0];
 if(id==='neck'){
  pivot=end(find(parts,'Kaula'),1);
  match=n=>/^(Pää|Vasen korva|Oikea korva|Hiusten|Vasen hiussuortuva|Oikea hiussuortuva|Hiusotsis|Vasen silmä|Oikea silmä|Vasen pupilli|Oikea pupilli|Vasen yläluomi|Oikea yläluomi|Vasen kulmakarva|Oikea kulmakarva|Nenä|Suu|Ylähuuli|Alahuuli)/.test(n);
 }else if(/^(shoulder|elbow|wrist)[LR]$/.test(id)){
  const side=id.endsWith('L')?'Vasen ':'Oikea ',type=id.replace(/[LR]$/,'');
  pivot=end(find(parts,side+(type==='wrist'?'kyynärvarsi':'olkavarsi')),type==='shoulder'?0:1);
  const terms=type==='shoulder'?['olkavarsi','kyynärvarsi','kämmen',...fingers]:type==='elbow'?['kyynärvarsi','kämmen',...fingers]:['kämmen',...fingers];
  match=n=>n.startsWith(side)&&terms.some(s=>n.includes(s));
  axis=type==='shoulder'?[0,0,1]:[1,0,0];
 }else if(/^(hip|knee)[LR]$/.test(id)){
  const side=id.endsWith('L')?'Vasen ':'Oikea ',hip=id.startsWith('hip');
  pivot=end(find(parts,side+'reisi'),hip?0:1);
  match=n=>n.startsWith(side)&&(hip?['reisi','sääri','juhlakengän','kengän']:['sääri','juhlakengän','kengän']).some(s=>n.includes(s));
 }else{
  const m=/^([LR])\.(etusormi|keskisormi|nimetön|pikkusormi|peukalo)\.([123])$/.exec(id);
  if(!m)return{ok:false,reason:'name'};
  const side=m[1]==='L'?'Vasen ':'Oikea ',k=Number(m[3]);
  pivot=end(find(parts,side+m[2]+' nivel '+k),0);
  match=n=>n.startsWith(side+m[2]+' nivel ')&&Number(n.replace(side+m[2]+' nivel ','' ).charAt(0))>=k;
  if(m[2]==='peukalo')axis=[0,0,1];
 }
 if(!pivot)return{ok:false,reason:'pivot'};
 const count=rotate(parts,match,pivot,axis,delta);
 return{ok:count>0,count};
}
function grip(side,strength=100){
 const result={};const m=clamp(strength/100,0,1);
 for(const finger of fingers)for(let j=1;j<=(finger==='peukalo'?2:3);j++)
  result[side+'.'+finger+'.'+j]=(finger==='peukalo'?-1:1)*([0,35,40,30][j])*m;
 return result;
}
function preset(name){
 if(name==='rest')return Object.fromEntries(JOINTS.map(k=>[k,0]));
 if(name==='gripR'||name==='gripL')return grip(name.endsWith('R')?'R':'L');
 if(name==='releaseR'||name==='releaseL')return grip(name.endsWith('R')?'R':'L',0);
 if(name==='wave')return{shoulderR:-145,elbowR:24,wristR:12,...grip('R',0)};
 if(name==='point')return{shoulderR:-96,elbowR:5,...grip('R',90),'R.etusormi.1':0,'R.etusormi.2':0,'R.etusormi.3':0};
 if(name==='door')return{shoulderR:-83,elbowR:-72,wristR:20,...grip('R',80)};
 return{};
}
const ease=t=>{const v=clamp(t,0,1);return v*v*(3-2*v)};
function rotateDoor(parts,deg){
 if(!door(parts)||!Number.isFinite(deg)||Math.abs(deg)>105)return{ok:false,reason:'door'};
 const hinge=parts.find(p=>p.name==='Oven sarana · D16M')?.points?.[0];
 const count=rotate(parts,n=>n==='Oven lehti · D16M'||n==='Oven kahva · D16M',hinge,[0,1,0],deg);
 return{ok:count===2,count};
}
function morph(parts,scale,eye){
 const head=find(parts,'Pää'),up=head&&norm(sub(head.points[3],head.points[9]));
 if(!up)return;
 for(const p of parts){
  const match=eye?/^(Vasen|Oikea) (silmä|pupilli) · D16L$/.test(p.name):p.name==='Suu · D16L';
  if(!match)continue;
  const c=mean(p.points);
  p.points=p.points.map(pt=>{const delta=sub(pt,c),vertical=delta.reduce((s,v,i)=>s+v*up[i],0);return pt.map((x,i)=>+(x+(scale-1)*vertical*up[i]).toFixed(7))});
 }
}
function pose(parts,entry,t){
 if(!entry||!Number.isFinite(t))return false;
 const sec=Math.max(0,t-(Number(entry.start)||0)),clip=entry.clip||'idle';
 if(door(parts)){if(clip==='dooropen')rotateDoor(parts,74*ease((sec-1.15)/1.45));return true;}
 if(!human(parts))return false;
 let angles={};
 if(['walk','run'].includes(clip)){
  const ph=2*Math.PI*sec/(clip==='run'?1.05:1.7),amp=clip==='run'?42:25;
  angles={hipL:Math.sin(ph)*amp,hipR:-Math.sin(ph)*amp,kneeL:Math.max(0,-Math.sin(ph))*35,kneeR:Math.max(0,Math.sin(ph))*35,
   shoulderL:-Math.sin(ph)*.7*amp,shoulderR:Math.sin(ph)*.7*amp,elbowL:-14,elbowR:-14};
 }else if(clip==='wave')angles={...preset('wave'),shoulderR:-137+10*Math.sin(sec*6),elbowR:18+15*Math.sin(sec*6)};
 else if(clip==='grasp'||clip==='dooropen')angles=Object.fromEntries(Object.entries(preset('door')).map(([k,v])=>[k,v*ease((sec-.35)/.75)]));
 else if(clip==='point')angles=preset('point');
 else if(clip==='bow')angles={neck:15*Math.sin(Math.min(sec/2,1)*Math.PI)};
 else if(clip==='talk')angles={neck:4*Math.sin(sec*2.6),shoulderR:-12+6*Math.sin(sec*3)};
 else if(clip==='juggle'){
  // The native palm positions define the release / catch sockets for D11.
  // Two opposing arms oscillate at a phase matched to the 1.27s ball flight.
  const cycle=2*Math.PI*sec/1.27;
  const leftPulse=Math.sin(cycle),rightPulse=Math.sin(cycle+Math.PI);
  angles={shoulderL:-43-13*leftPulse,shoulderR:43+13*rightPulse,
   elbowL:-19-9*Math.sin(cycle-.45),elbowR:-19-9*Math.sin(cycle+Math.PI-.45),
   wristL:-12+12*leftPulse,wristR:-12-12*rightPulse,
   neck:2*Math.sin(sec*.8)};
  // Fingers stay open during release and curl slightly around catches.
  const leftGrip=.55*(1-Math.max(0,leftPulse)),rightGrip=.55*(1-Math.max(0,rightPulse));
  for(const [joint,value] of Object.entries(grip('L',leftGrip*70)))angles[joint]=value;
  for(const [joint,value] of Object.entries(grip('R',rightGrip*70)))angles[joint]=value;
 }
 else angles={neck:2*Math.sin(sec*1.8)};
 for(const [joint,deg] of Object.entries(angles))if(Math.abs(deg)>1e-8)rotateJoint(parts,joint,deg);
 if(clip==='talk')morph(parts,1+2.7*(.5+.5*Math.sin(sec*12.6)),false);
 const blink=Math.max(0,1-Math.abs((sec%4.2)-3.25)/.095);
 if(blink>.01)morph(parts,1-.915*blink*blink,true);
 window.AstralAssistantExpressionD16U?.apply?.(parts,entry,sec);
 return true;
}
function contact(entries,partsOf,time){
 const a=entries?.find(e=>B()?.resolve(e.id)?.name==='Taikurin apulainen'&&e.clip==='grasp');
 const d=entries?.find(e=>B()?.resolve(e.id)?.name==='Taikurin ovi'&&e.clip==='dooropen');
 if(!a||!d||!Number.isFinite(time)||typeof partsOf!=='function')return{ok:false};
 const arm=partsOf(a.id),parts=partsOf(d.id),hand=arm.find(p=>p.name==='Oikea kämmen · D16L'),
  handle=parts.find(p=>p.name==='Oven kahva · D16M'),forearm=arm.find(p=>p.name==='Oikea kyynärvarsi · D16L');
 if(!hand||!handle||!forearm)return{ok:false};
 const delta=sub(mean(handle.points),mean(hand.points)),distance=len(delta);
 const sec=Math.max(0,time-Math.max(Number(a.start)||0,Number(d.start)||0));
 const amount=ease((sec-.82)/.32)*(1-ease((sec-2.35)/.65));
 if(distance>.77||amount<.002)return{ok:false,distance};
 const v=delta.map(n=>n*amount);
 for(const part of arm){
  if(/^(Oikea (kämmen|etusormi|keskisormi|nimetön|pikkusormi|peukalo))/.test(part.name))
    part.points=part.points.map(p=>add(p,v));
  else if(part===forearm){
   const half=Math.floor(part.points.length/2);
   part.points=part.points.map((p,i)=>add(p,v.map(d=>i>=half?d:0)));
  }
 }
 return{ok:true,distance,after:distance*(1-amount)};
}
function modelDoor(){
 const z=1.569,y0=-.135,y1=.505,x0=-.30,x1=.30;
 const line=(name,pts,color)=>({name,shape:'line',points:pts,edges:pts.slice(1).map((_,i)=>[i,i+1]),color});
 return[
  line('Oven kehys · D16M',[[x0,y0,z],[x0,y1,z],[x1,y1,z],[x1,y0,z],[x0,y0,z]],'#e3c992'),
  line('Oven sarana · D16M',[[x0,y0,z],[x0,y1,z]],'#b4d0db'),
  line('Oven lehti · D16M',[[x0,y0,z+.01],[x0,y1,z+.01],[x1,y1,z+.01],[x1,y0,z+.01],[x0,y0,z+.01]],'#bd805a'),
  line('Oven kahva · D16M',[[x1-.1,.12,z+.027],[x1-.055,.12,z+.06],[x1+.012,.12,z+.06]],'#f4d999')
 ];
}
const entities=()=>B()?.entities?.()||[];
const humanList=()=>entities().filter(e=>e.name==='Taikurin apulainen');
const doorList=()=>entities().filter(e=>e.name==='Taikurin ovi');
let selected='',selectedDoor='',installed=false,batch=0,last=null;
const chosen=()=>humanList().find(x=>x.id===selected)||humanList().at(-1);
const chosenDoor=()=>doorList().find(x=>x.id===selectedDoor)||doorList().at(-1);
function refresh(){
 const sync=(id,list,caption)=>{const el=document.getElementById(id);if(!el)return list.at(-1)?.id||'';
  const old=el.value;el.replaceChildren();
  list.forEach((e,i)=>{const option=document.createElement('option');option.value=e.id;option.textContent=caption+' '+(i+1);el.append(option);});
  el.value=list.some(e=>e.id===old)?old:(list.at(-1)?.id||'');return el.value;};
 selected=sync('d16m-actor',humanList(),tr('Apulainen','Assistant'));
 selectedDoor=sync('d16m-door',doorList(),tr('Ovi','Door'));
 return{assistants:humanList().length,doors:doorList().length};
}
function note(s){for(const id of ['d16m-note','d16m-house-note']){const el=document.getElementById(id);if(el)el.textContent=s}}
function createDoor(){
 const x=doorList().at(-1);if(x){selectedDoor=x.id;refresh();return{ok:true,id:x.id,existing:true}}
 const r=B()?.insertCharacter?.(modelDoor(),'Taikurin ovi');
 if(!r?.id)return{ok:false,reason:'capacity'};
 selectedDoor=r.id;refresh();return{ok:true,id:r.id,parts:4};
}
function setJoint(joint,angle,id=chosen()?.id){
 const r=B()?.d16mJoint?.(id,{[joint]:Number(angle)})||{ok:false,reason:'native'};
 if(r.ok)note(tr('Nivel päivitetty','Joint updated'));last=r;return r;
}
function usePreset(name,id=chosen()?.id){
 const r=B()?.d16mJoint?.(id,preset(name))||{ok:false,reason:'native'};
 if(r.ok)note(tr('Asento päivitetty','Pose updated')+' · '+name);last=r;return r;
}
function setDoor(angle){
 const r=B()?.d16mDoor?.(chosenDoor()?.id,angle)||{ok:false,reason:'door'};
 if(r.ok)note(tr('Ovi: ','Door: ')+angle+'°');last=r;return r;
}
function clip(id,name){
 const animator=A();if(!id||!animator?.addExisting)return{ok:false,reason:'actor'};
 // Track edits are stored first. Opening presentation remains a separate action.
 batch++;
 try{
  if(!animator.addExisting(id))return{ok:false,reason:'tracks'};
  animator.clip(name);return{ok:true,id,clip:name};
 }finally{batch--;}
}
function animateAssistant(name='wave'){const id=chosen()?.id;return clip(id,name)}
function doorShow(){
 const character=chosen(),door=createDoor();if(!character||!door.ok)return{ok:false,reason:'actors'};
 if(A()?.scene()?.playing)A().play();
 B()?.d16mDoor?.(door.id,0);
 const reach=B()?.d16mApproachDoor?.(character.id,door.id);
 if(!reach?.ok){note(tr('Siirrä hahmo lähemmäksi ovea','Move the character nearer the door'));return{ok:false,reason:'reach',reach};}
 const a=clip(character.id,'grasp'),d=clip(door.id,'dooropen');
 note(a.ok&&d.ok?tr('Tartunta ja oven avaus yhdellä aikajanalla','Grip and door on one timeline'):tr('Raitojen lisäys epäonnistui','Tracks failed'));
 return{ok:a.ok&&d.ok,character:a,door:d,reach};
}
function playback(){
 const anim=A();if(!anim?.scene()?.enabled)anim?.enter?.();
 anim?.play?.();return anim?.scene?.()?.playing;
}
function seek(t){
 const anim=A();if(!anim?.scene()?.enabled)anim?.enter?.();
 anim?.previewAt?.(Number(t));return anim?.scene?.()?.time;
}
function install(){
 if(installed)return true;
 const menu=document.getElementById('d16l-menu-panel'),card=document.getElementById('d16l-card'),house=document.getElementById('d16k-card');
 if(!menu||!card)return false;
 const css=document.createElement('style');css.id='d16m-style';css.textContent='#d16m-panel,#d16m-card,#d16m-house{padding:9px;margin:7px 0;border:1px solid #a99872;border-radius:9px;background:#19394c;color:#fff0d0}#d16m-panel label{display:block;font:12px system-ui;margin:6px 0}#d16m-panel select,#d16m-panel input{max-width:100%;box-sizing:border-box;min-height:38px}#d16m-panel button,#d16m-card button,#d16m-house button{margin:3px;padding:7px;min-height:42px;max-width:100%;white-space:normal;border:1px solid #bda579;border-radius:7px;background:#395a71;color:#fff1d2;font:600 12px system-ui}#d16m-note,#d16m-house-note{font:12px/1.4 system-ui;overflow-wrap:anywhere}';
 document.head.append(css);
 const button=(parent,id,text,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;b.onclick=fn;parent.append(b);return b};
 const pane=document.createElement('section');pane.id='d16m-panel';
 const h=document.createElement('strong');h.textContent=tr('Nivelet ja animaatiot','Joints and animations');pane.append(h);
 const actor=document.createElement('select');actor.id='d16m-actor';actor.onchange=()=>{selected=actor.value;};
 pane.append(actor);
 const joint=document.createElement('select');joint.id='d16m-joint';
 for(const id of JOINTS){const opt=document.createElement('option');opt.value=id;opt.textContent=labels[id];joint.append(opt)}
 pane.append(joint);
 const slider=document.createElement('input');slider.type='range';slider.id='d16m-angle';slider.min='-90';slider.max='90';slider.step='5';slider.value='0';
 const output=document.createElement('output');output.textContent='0°';slider.oninput=()=>output.textContent=slider.value+'°';
 joint.onchange=()=>{slider.min=String(-Math.min(155,limits[joint.value]));slider.max=String(Math.min(155,limits[joint.value]));slider.value='0';output.textContent='0°'};
 pane.append(slider,output);
 button(pane,'d16m-apply',tr('Aseta nivel','Set joint'),()=>setJoint(joint.value,slider.value));
 button(pane,'d16m-grip',tr('Tartu oikealla','Grip right'),()=>usePreset('gripR'));
 button(pane,'d16m-release',tr('Vapauta','Release'),()=>usePreset('releaseR'));
 button(pane,'d16m-wave',tr('Vilkutusasento','Wave pose'),()=>usePreset('wave'));
 button(pane,'d16m-point',tr('Osoita','Point'),()=>usePreset('point'));
 button(pane,'d16m-reset',tr('Nollaa nivelet','Reset joints'),()=>usePreset('rest'));
 const noteEl=document.createElement('p');noteEl.id='d16m-note';pane.append(noteEl);menu.append(pane);
 const box=document.createElement('section');box.id='d16m-card';
 const title=document.createElement('strong');title.textContent=tr('🎬 Apulaisen animaatiot','🎬 Assistant animations');
 const p=document.createElement('p');p.textContent=tr('Kaikki liikkeet käyttävät Astralin yhteistä aikajanaa ja oikeita XYZ-osia.','All motions use the shared Astral timeline and true XYZ geometry.');
 box.append(title,p);
 for(const [key,text] of [['idle',tr('Hengitä','Breathe')],['walk',tr('Kävele','Walk')],['run',tr('Juokse','Run')],['wave',tr('Vilkuta','Wave')],['point',tr('Osoita','Point')],['grasp',tr('Tartu','Grasp')],['talk',tr('Puhu','Talk')],['bow',tr('Kumarru','Bow')]])
  button(box,'d16m-clip-'+key,text,()=>animateAssistant(key));
 button(box,'d16m-open-door',tr('🚪 Avaa ovi','🚪 Open door'),doorShow);
 button(box,'d16m-play',tr('▶ Toista / pysäytä','▶ Play / pause'),playback);
 const time=document.createElement('input');time.id='d16m-seek';time.type='range';time.min='0';time.max='5';time.step='.2';time.value='0';time.onchange=()=>seek(time.value);box.append(time);
 card.insertAdjacentElement('afterend',box);
 if(house){
  const hbox=document.createElement('section');hbox.id='d16m-house';
  button(hbox,'d16m-add-door',tr('Lisää ovi ja kahva','Add door and handle'),createDoor);
  button(hbox,'d16m-door-open',tr('Ovi auki 75°','Door open 75°'),()=>setDoor(75));
  button(hbox,'d16m-door-close',tr('Ovi kiinni','Door closed'),()=>setDoor(0));
  button(hbox,'d16m-door-demo',tr('Apulainen avaa oven · esitys','Assistant opens door · demo'),doorShow);
  const noteH=document.createElement('p');noteH.id='d16m-house-note';hbox.append(noteH);house.append(hbox);
 }
 installed=true;refresh();return true;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralAssistantMotionD16M=Object.freeze({version:'D16M',JOINTS,limits,rotateJoint,rotateDoor,pose,contact,grip,preset,modelDoor,
 createDoor,setJoint,usePreset,setDoor,animateAssistant,doorShow,playback,seek,refresh,batching:()=>batch>0,
 status:()=>({installed,assistants:humanList().length,doors:doorList().length,last})});
})();