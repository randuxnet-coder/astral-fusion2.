/* Astral D16V – Magician upgrade: mobile trick controls, shared-clock arm gestures,
 * current-XYZ wardrobe, expressive face and visible five-finger gloves.
 * Preview polygons never mutate saved strokes or allocate another canvas/clock. */
(()=>{'use strict';
if(window.AstralMagicianD16V)return;
const KEY='astral.d16v.magician.v1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let intensity=70,visual='royal',installed=false,section=null,observer=null;
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s?.v===1){if(Number.isFinite(s.intensity))intensity=Math.max(20,Math.min(100,s.intensity));if(['royal','noir','festival'].includes(s.visual))visual=s.visual}}catch(_){}
const palettes={royal:{robe:'#59378b',trim:'#e4bc67',skin:'#f5ceac',glove:'#f6dac2',hair:'#29233e',boot:'#25283c'},noir:{robe:'#192d46',trim:'#c5d0e1',skin:'#f5ceac',glove:'#c9cfde',hair:'#252034',boot:'#1b2430'},festival:{robe:'#7d345e',trim:'#f8cb8a',skin:'#f5ceac',glove:'#fff1cd',hair:'#4a2936',boot:'#3d2d45'}};
const M=()=>window.AstralAnimator,B=()=>window.AstralAnimationBridge;
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mean=pts=>mul(pts.reduce(add,[0,0,0]),1/pts.length);
const color=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
const blend=(a,b,t)=>a.map((n,i)=>Math.max(0,Math.min(1,n*(1-t)+b[i]*t)));
const part=(all,n)=>all.find(p=>p.name===n);
function spin(p,pivot,deg){
 const v=sub(p,pivot),c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
 return add(pivot,[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]).map(x=>+x.toFixed(7));
}
function pose(parts,entry,sec){
 if(!Array.isArray(parts)||!Number.isFinite(sec)||!parts.some(p=>p.name==='Taikurin pää'))return false;
 const clip=entry?.clip||'idle';
 const f=intensity/100;
 let right=0,left=0,head=0;
 if(clip==='wave'){right=65*f+10*f*Math.sin(sec*5.5);left=-7*f}
 else if(clip==='point'){right=43*f;left=8*f}
 else if(clip==='talk'){right=23*f+9*f*Math.sin(sec*3.4);left=-15*f}
 else if(clip==='bow'){head=10*f*Math.sin(Math.PI*Math.min(1,sec/1.6))}
 else if(clip==='juggle'){right=25*f+8*f*Math.sin(sec*4.9);left=-25*f+8*f*Math.sin(sec*4.9+Math.PI)}
 else if(clip==='idle'){head=2*f*Math.sin(sec*1.3)}
 const shoulder=(side,angle)=>{
  if(!angle)return;
  const elbow=part(parts,side+' olkavarsi'),forearm=part(parts,side+' kyynärvarsi'),palm=part(parts,side+' kämmen');
  if(!elbow?.points?.length)return;
  // Shoulder pivot: mirror the elbow joint across the upper-arm centre.
  // Works for the old 2-point line (centre is the segment midpoint) and
  // for the volumetric oval (centre is the segment midpoint too). The
  // nearest-point-to-torso guess is wrong for ovals: it lands low on the
  // arm instead of at the shoulder.
  const elbowBall=part(parts,side+' kyynärpää');
  const elbowJoint=elbowBall?.points?.length?mean(elbowBall.points):elbow.points[elbow.points.length-1];
  const upperCentre=mean(elbow.points);
  const pivot=upperCentre.map((v,i)=>2*v-elbowJoint[i]);
  const members=[elbow,elbowBall,forearm,palm];
  // The wand is drawn into the hand only for the interaction wave;
  // in every other clip it stays tucked at the waist.
  if(side==='Oikea'&&clip==='wave')members.push(part(parts,'Taikurin sauva'));
  members.push(...parts.filter(p=>p.name===side+' kalvosin · D16ZB'));
  members.push(...parts.filter(p=>p.name?.startsWith('Taikurin '+side+' ')&&p.name.endsWith(' · D16W')));
  for(const m of members.filter(Boolean))m.points=m.points.map(v=>spin(v,pivot,side==='Oikea'?angle:-angle));
 };
 if(clip==='wave'){
  // Interaction gesture: draw the wand from the waist into the right
  // hand first, so the arm rotation below carries it as a wave.
  const wand=part(parts,'Taikurin sauva'),palm=part(parts,'Oikea kämmen'),forearm=part(parts,'Oikea kyynärvarsi');
  if(wand?.points?.length===2&&palm?.points?.length&&forearm?.points?.length){
   const c=mean(palm.points),dir=norm(sub(c,mean(forearm.points)));
   const len=Math.hypot(...sub(wand.points[1],wand.points[0]));
   wand.points=[c,add(c,mul(dir,len))].map(p=>p.map(x=>+x.toFixed(7)));
  }
 }
 shoulder('Oikea',right);shoulder('Vasen',left);
 if(head){
  const h=part(parts,'Taikurin pää'),nose=part(parts,'Taikurin nenä');
  const pivot=h?.points?.length?mean(h.points):null;
  if(pivot)for(const p of [h,nose,part(parts,'Taikurin leuka'),...parts.filter(p=>/^Taikurin (kasvo|hius) .* · D16ZB$/.test(p.name||''))].filter(Boolean))p.points=p.points.map(v=>spin(v,pivot,head));
 }
 return true;
}
function facePoint(c,x,y,z,U,V,W){
 return add(c,add(add(mul(U,x),mul(V,y)),mul(W,z)));
}
function makeTri(out,a,b,c,co,alpha=1){
 if(out.length>=1900||!finite(a)||!finite(b)||!finite(c))return;
 out.push({v:[a,b,c],c:co,a:alpha});
}
function disk(out,ctr,rx,ry,U,V,co,n=10){
 for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
  const A=add(ctr,add(mul(U,rx*Math.cos(a)),mul(V,ry*Math.sin(a))));
  const B=add(ctr,add(mul(U,rx*Math.cos(b)),mul(V,ry*Math.sin(b))));
  makeTri(out,ctr,A,B,co);
 }
}
function ribbon(out,arr,width,co,U,V){
 for(let i=0;i<arr.length-1;i++){
  const a=arr[i],b=arr[i+1],d=sub(b,a),normal=norm(add(mul(U,-d.reduce((s,x,k)=>s+x*V[k],0)),mul(V,d.reduce((s,x,k)=>s+x*U[k],0))));
  const k=mul(normal,width);
  makeTri(out,add(a,k),sub(a,k),add(b,k),co);
  makeTri(out,sub(a,k),add(b,k),sub(b,k),co);
 }
}
function ellipsoid(out,p,paint,trim,decorate=false){
 const pts=p.points;
 if(pts?.length!==36||!pts.every(finite))return null;
 const c=mean(pts),vx=sub(pts[0],c),vy=sub(pts[3],c),vz=sub(pts[15],c);
 const rx=Math.hypot(...vx),ry=Math.hypot(...vy),rz=Math.hypot(...vz);
 if(Math.min(rx,ry,rz)<.003||Math.max(rx,ry,rz)>8)return null;
 const U=norm(vx),V=norm(vy),W=norm(vz),N=12,T=8;
 const sphere=(t,f)=>facePoint(c,rx*Math.sin(t)*Math.cos(f),ry*Math.cos(t),rz*Math.sin(t)*Math.sin(f),U,V,W);
 for(let j=0;j<T;j++)for(let i=0;i<N;i++){
  const t0=Math.PI*j/T,t1=Math.PI*(j+1)/T,a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N;
  const trimStripe=decorate&&i%6===0&&j>1&&j<7;
  const base=trimStripe?trim:blend(paint,[.1,.1,.12],.045*(j%3));
  const q0=sphere(t0,a),q1=sphere(t1,a),q2=sphere(t1,b),q3=sphere(t0,b);
  makeTri(out,q0,q1,q2,base);makeTri(out,q0,q2,q3,base);
 }
 return{c,rx,ry,rz,U,V,W};
}
function fingers(out,p,paint){
 if(p?.points?.length!==36)return;
 const c=mean(p.points),rx=Math.hypot(...sub(p.points[0],c)),ry=Math.hypot(...sub(p.points[3],c)),rz=Math.hypot(...sub(p.points[15],c));
 const U=norm(sub(p.points[0],c)),V=norm(sub(p.points[3],c)),W=norm(sub(p.points[15],c));
 for(let i=0;i<5;i++){
  const isThumb=i===0,offset=isThumb?-1.04:(i-2.25)*.44;
  const at=facePoint(c,rx*offset,ry*(isThumb?-.08:-.6),rz*.25,U,V,W);
  const end=facePoint(c,rx*(offset+(isThumb?-.3:0)),ry*(isThumb?-.72:-1.62-(i%3)*.09),rz*.5,U,V,W);
  const a=add(at,mul(U,rx*.16)),b=sub(at,mul(U,rx*.16)),d=add(end,mul(U,rx*.13)),e=sub(end,mul(U,rx*.13));
  makeTri(out,a,b,d,paint);makeTri(out,b,d,e,paint);
 }
}
function polygons(items){
 if(!Array.isArray(items))return[];
 const all=items.filter(p=>p?.name&&p.points?.length&&p.points.every(finite));
 if(!part(all,'Taikurin pää')||!part(all,'Taikurin vartalo'))return[];
 const out=[],palette=palettes[visual],robe=color(palette.robe),gold=color(palette.trim),skin=color(palette.skin),glove=color(palette.glove),boot=color(palette.boot),dark=color(palette.hair);
 const torso=ellipsoid(out,part(all,'Taikurin vartalo'),robe,gold,true);
 const head=ellipsoid(out,part(all,'Taikurin pää'),skin,skin);
 for(const n of ['Oikea kämmen','Vasen kämmen']){
  const p=part(all,n);if(p){ellipsoid(out,p,glove,glove);if(!all.some(q=>q.name.startsWith('Taikurin '+n.split(' ')[0]+' ' )&&q.name.endsWith(' · D16W')))fingers(out,p,glove);}
 }
 for(const n of ['Oikea kenkä','Vasen kenkä']){const p=part(all,n);if(p)ellipsoid(out,p,boot,gold)}
 if(head&&!part(all,'Taikurin kasvo silmä vasen · D16ZB')){
  const {c,rx,ry,rz,U,V,W}=head;
  // D08a head is +Z facing: align details to its deformed/orbiting XYZ frame.
  const loc=(x,y,z)=>facePoint(c,x*rx,y*ry,z*rz,U,V,W);
  for(const side of [-1,1]){
   disk(out,loc(side*.43,.16,.90),rx*.23,ry*.16,U,V,color('#fbf3e9'),12);
   disk(out,loc(side*.43,.13,1.04),rx*.087,ry*.105,U,V,color('#3d657b'),10);
   const eyebrow=[loc(side*.22,.48,.91),loc(side*.43,.55,.91),loc(side*.66,.49,.90)];
   ribbon(out,eyebrow,rx*.026,dark,U,V);
  }
  ribbon(out,[loc(-.43,-.43,.91),loc(-.20,-.52,.98),loc(0,-.54,.99),loc(.20,-.52,.98),loc(.43,-.43,.91)],rx*.035,color('#8e4a50'),U,V);
 }
 if(torso){
  const {c,rx,ry,rz,U,V,W}=torso;
  ribbon(out,[facePoint(c,0,ry*.82,rz*1.02,U,V,W),facePoint(c,0,-ry*.75,rz*1.03,U,V,W)],rx*.025,gold,U,V);
 }
 return out;
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({v:1,intensity,visual}))}catch(_){}
 document.dispatchEvent(new CustomEvent('astral:d16s-style',{detail:{magician:visual}}));
}
function options(){
 return{visual,intensity};
}
function setup(){
 const api=M();
 if(!api?.magicCreate)return{ok:false,reason:'unavailable'};
 if(!window.AstralBoard3D?.getStatus?.()?.active)return{ok:false,reason:'3d-required'};
 if(!api.scene()?.enabled)api.enter();
 const ok=api.magicCreate();
 if(!ok)return{ok:false,reason:'scene-capacity-or-model'};
 const actors=api.magicActors?.();
 if(actors?.magician?.id)B()?.selectActor?.(actors.magician.id);
 return{ok:true,actors:Object.keys(actors||{})};
}
function show(){
 const api=M(),start=setup();
 if(!start.ok)return start;
 if(!api.createMagicShow?.())return{ok:false,reason:'sequencer'};
 api.previewAt(0);
 if(!api.scene()?.playing)api.play();
 return{ok:true,seconds:api.scene()?.timeline?window.AstralSequencerD08b?.length?.(api.scene().timeline):32};
}
function gesture(clip){
 const init=setup();if(!init.ok)return init;
 const api=M(),id=api.magicActors()?.magician?.id;if(!id)return{ok:false,reason:'magician'};
 B()?.selectActor?.(id);api.addExisting(id);api.clip(clip);api.previewAt(0);if(!api.scene()?.playing)api.play();
 return{ok:true,clip};
}
function prop(kind){
 const init=setup();if(!init.ok)return init;
 const ok=M()?.magicStep?.(kind);
 return{ok:!!ok,kind,reason:ok?null:'socket'};
}
function report(fi,en,err=false){
 const el=document.getElementById('astral-d16v-report');
 if(el){el.textContent=tr(fi,en);el.dataset.error=err?'yes':'no';}
}
function action(fn,label){
 let result;try{result=fn()}catch(e){result={ok:false,reason:String(e?.message||e)}}
 if(result?.ok)report(label+' ✓',label+' ✓');else report(tr('Toiminto ei onnistunut: ','Action failed: ')+(result?.reason||'?'),tr('Toiminto ei onnistunut: ','Action failed: ')+(result?.reason||'?'),true);
 return result;
}
function makeButton(fi,en,callback){
 const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.addEventListener('click',callback);return b;
}
function install(){
 if(installed)return true;
 const parent=document.getElementById('astral-d16r-panel');
 if(!parent)return false;
 const css=document.createElement('style');css.id='astral-d16v-css';
 css.textContent='#astral-d16v{border-top:1px solid #b49b77;margin-top:12px;padding-top:8px;font:12px/1.4 system-ui;color:#ffe6bf}#astral-d16v strong{display:block;margin:3px 0 8px}#astral-d16v .d16v-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#astral-d16v button{min-height:43px;padding:5px 4px;font:650 11px/1.35 system-ui;color:#fff1d8;background:#375064;border:1px solid #b39a6e;border-radius:8px;white-space:normal}#astral-d16v .d16v-main{grid-column:1/-1;background:#8a6036;font-size:13px}#astral-d16v label{display:block;margin:9px 0 3px}#astral-d16v input{width:100%;height:28px;touch-action:manipulation}#astral-d16v select{width:100%;min-height:37px;color:#172d40;background:#f7eedc;border-radius:7px;padding:4px}#astral-d16v-report{display:block;margin:6px 0;color:#ead49f;overflow-wrap:anywhere}#astral-d16v-report[data-error=yes]{color:#ffc4a1}';
 document.head.append(css);
 section=document.createElement('section');section.id='astral-d16v';
 const title=document.createElement('strong');title.textContent=tr('🎩 Taikurin temput ja ohjaus','🎩 Magician tricks and controls');
 const grid=document.createElement('div');grid.className='d16v-grid';
 grid.append(makeButton('Lisää taikuri, hattu ja pupu','Add magician, hat and rabbit',()=>action(setup,'Mallit lisätty')));
 const full=makeButton('▶ Esitä 32 s hattutemppu','▶ Perform 32s hat trick',()=>action(show,'Esitys käynnissä'));full.className='d16v-main';grid.append(full);
 grid.append(makeButton('Vilkuta','Wave',()=>action(()=>gesture('wave'),'Vilkuttaa')));
 grid.append(makeButton('Osoita','Point',()=>action(()=>gesture('point'),'Osoittaa')));
 grid.append(makeButton('Kumarru','Bow',()=>action(()=>gesture('bow'),'Kumartaa')));
 grid.append(makeButton('Puhu','Talk',()=>action(()=>gesture('talk'),'Puhuu')));
 grid.append(makeButton('Hattu päähän','Hat on head',()=>action(()=>prop('hatHead'),'Hattu kiinnitetty')));
 grid.append(makeButton('Pupu hatusta','Rabbit from hat',()=>action(()=>prop('rabbitOut'),'Pupu näkyvissä')));
 const label=document.createElement('label');label.textContent=tr('Käden liikkeen voimakkuus','Arm motion amplitude');label.htmlFor='astral-d16v-intensity';
 const slider=document.createElement('input');slider.id='astral-d16v-intensity';slider.type='range';slider.min='20';slider.max='100';slider.step='5';slider.value=String(intensity);
 const meter=document.createElement('span');meter.textContent=intensity+' %';
 slider.addEventListener('input',()=>{intensity=Number(slider.value);meter.textContent=intensity+' %';save()});
 const label2=document.createElement('label');label2.textContent=tr('Taikurin puku','Magician outfit');label2.htmlFor='astral-d16v-visual';
 const select=document.createElement('select');select.id='astral-d16v-visual';
 for(const [val,label] of [['royal',tr('Kuninkaallinen','Royal')],['noir',tr('Tumma','Dark')],['festival',tr('Juhla','Festival')]]){
  const o=document.createElement('option');o.value=val;o.textContent=label;select.append(o);
 }
 select.value=visual;select.addEventListener('change',()=>{visual=select.value;save()});
 const reportEl=document.createElement('span');reportEl.id='astral-d16v-report';reportEl.setAttribute('role','status');reportEl.setAttribute('aria-live','polite');
 reportEl.textContent=tr('Valitse malli, ele tai kokonainen esitys.','Choose a model, gesture, or full performance.');
 section.append(title,grid,label,slider,meter,label2,select,reportEl);
 const close=parent.lastElementChild;const details=document.createElement('details');details.id='astral-d16x-advanced';
 const summary=document.createElement('summary');summary.textContent=tr('Taikurin tarkemmat säädöt ja sorminivelet','Magician advanced controls and finger joints');
 details.append(summary,section);
 if(close?.parentElement===parent)parent.insertBefore(details,close);else parent.append(details);
 installed=true;return true;
}
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{if(install()){observer.disconnect();observer=null;}});
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralMagicianD16V=Object.freeze({version:'D16V',pose,polygons,setup,show,gesture,prop,install,config:(value)=>{if(value?.intensity!==undefined&&Number.isFinite(value.intensity))intensity=Math.max(20,Math.min(100,value.intensity));if(palettes[value?.visual])visual=value.visual;save();return options()},status:()=>({...options(),installed})});
})();