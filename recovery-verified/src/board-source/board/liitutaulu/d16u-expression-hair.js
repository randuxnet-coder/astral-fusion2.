/* Astral D16U · Expressions and moving hair, animated in existing XYZ character.
 * No new model, canvas, RAF, saved strokes, or source geometry edits. */
(()=>{'use strict';
if(window.AstralAssistantExpressionD16U)return;
const KEY='astral.d16u.facehair.v1';
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const MOODS={auto:['Automaattinen','Automatic'],neutral:['Neutraali','Neutral'],smile:['Hymy','Smile'],surprise:['Hämmästys','Surprise']};
const HAIR={off:['Ei liikettä','Still'],soft:['Luonnollinen','Natural'],lively:['Esiintyminen','Performance']};
let mood='auto',hair='soft',panelReady=false,controls=null,observer=null,changed=0;
try{let a=JSON.parse(localStorage.getItem(KEY)||'null');if(a?.version===1){if(MOODS[a.mood])mood=a.mood;if(HAIR[a.hair])hair=a.hair}}catch(_){}
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mean=a=>mul(a.reduce(add,[0,0,0]),1/a.length);
function activeMood(clip){
 if(mood!=='auto')return mood;
 if(['juggle','wave','bow','grasp','dooropen'].includes(clip))return 'smile';
 if(clip==='talk')return 'smile';
 if(clip==='jump')return 'surprise';
 return 'neutral';
}
function face(parts,expression,sec,clip){
 if(expression==='neutral')return 0;
 const mouth=parts.find(p=>p.name==='Suu · D16L');
 const head=parts.find(p=>p.name==='Pää · D16L');
 if(!mouth?.points?.length||!head?.points?.length)return 0;
 const c=mean(mouth.points),hc=mean(head.points);
 const xAxis=norm(sub(head.points[0],hc));
 const yAxis=norm(sub(head.points[3],hc));
 const radius=Math.max(.0001,...mouth.points.map(p=>Math.abs(sub(p,c).reduce((s,v,i)=>s+v*xAxis[i],0))));
 const amount=expression==='smile'?.18:.3;
 const open=expression==='surprise'?1.65:1;
 mouth.points=mouth.points.map(p=>{
  const v=sub(p,c),x=v.reduce((s,k,i)=>s+k*xAxis[i],0),y=v.reduce((s,k,i)=>s+k*yAxis[i],0);
  const smile=expression==='smile'?amount*radius*Math.pow(Math.abs(x)/radius,1.5):0;
  const extra=add(mul(yAxis,smile+(open-1)*y),mul(xAxis,0));
  return add(p,extra).map(z=>+z.toFixed(7));
 });
 // Subtle matching eyebrow expression; native eyelid and pupil geometry are untouched.
 for(const p of parts){
  if(!/^(Vasen|Oikea) kulmakarva · D16L$/.test(p.name)||!p.points?.every(finite))continue;
  const offset=expression==='surprise'?.018:.005;
  p.points=p.points.map(q=>add(q,mul(yAxis,offset)));
 }
 return 1;
}
function hairMove(parts,sec,clip,mode){
 if(mode==='off'||!Number.isFinite(sec))return 0;
 let n=0;
 const speed=['walk','run','juggle'].includes(clip)?2*Math.PI/(clip==='run'?1.05:clip==='juggle'?1.27:1.7):1.15;
 const amp=mode==='lively'?.019:.009;
 for(const p of parts){
  if(!/^(Vasen|Oikea) hiussuortuva [1-3] · D16L$/.test(p.name))continue;
  const pts=p.points;
  if(!Array.isArray(pts)||pts.length<12||pts.length%2||!pts.every(finite))continue;
  const half=pts.length/2,root=mean(pts.slice(0,half)),tip=mean(pts.slice(half));
  const shaft=norm(sub(tip,root));
  let side=norm([-shaft[2],0,shaft[0]]);
  if(Math.hypot(...side)<.1)side=[1,0,0];
  const back=norm([shaft[1],-shaft[0],.2]);
  const phase=(p.name.startsWith('Vasen')?0:Math.PI*.6)+(Number(p.name.match(/suortuva ([1-3])/)[1])-1)*.52;
  const speedFactor=clip==='run'?1.35:clip==='juggle'?1.15:1;
  const lateral=amp*speedFactor*Math.sin(speed*sec+phase-.55);
  const depth=.38*amp*Math.sin(speed*sec*.72+phase+.9);
  p.points=pts.map((v,i)=>{
   const w=i<half?0:1;
   return add(v,add(mul(side,lateral*w),mul(back,depth*w))).map(x=>+x.toFixed(7));
  });
  n++;
 }
 return n;
}
function apply(parts,entry,sec){
 if(!Array.isArray(parts)||!parts.some(p=>p.actorName==='Taikurin apulainen'))return {ok:false,reason:'actor'};
 if(!Number.isFinite(sec))return {ok:false,reason:'time'};
 const clip=entry?.clip||'idle',expression=activeMood(clip);
 const f=face(parts,expression,sec,clip),h=hairMove(parts,sec,clip,hair);
 changed++;
 return{ok:true,face:f,hair:h,clip,expression};
}
function redraw(){
 document.dispatchEvent(new CustomEvent('astral:d16s-style',{detail:{face:mood,hair}}));
}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify({version:1,mood,hair}))}catch(_){}
}
function set(part,value){
 if(part==='mood'&&MOODS[value])mood=value;
 else if(part==='hair'&&HAIR[value])hair=value;
 else return{ok:false,reason:'invalid'};
 persist();refresh();redraw();return{ok:true,mood,hair};
}
function refresh(){
 if(!controls)return;
 for(const b of controls.querySelectorAll('button[data-mood]'))b.setAttribute('aria-pressed',String(b.dataset.mood===mood));
 for(const b of controls.querySelectorAll('button[data-hair]'))b.setAttribute('aria-pressed',String(b.dataset.hair===hair));
 const s=controls.querySelector('#astral-d16u-status');
 if(s)s.textContent=tr('Ilme: ','Expression: ')+MOODS[mood][document.documentElement.lang==='en'?1:0]+tr(' · Hiukset: ',' · Hair: ')+HAIR[hair][document.documentElement.lang==='en'?1:0];
}
function install(){
 if(panelReady)return true;
 const parent=document.getElementById('astral-d16s-panel');
 if(!parent)return false;
 const css=document.createElement('style');css.id='astral-d16u-css';
 css.textContent='#astral-d16u{border-top:1px solid #998373;margin:10px 0;padding-top:8px;color:#f9e7c9;font:12px/1.4 system-ui}#astral-d16u strong{display:block;margin:6px 0 4px}#astral-d16u .d16u-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#astral-d16u button{min-height:40px;padding:5px 4px;border:1px solid #bfa274;background:#284b63;color:#fff;border-radius:7px;font-size:11px;white-space:normal}#astral-d16u button[aria-pressed=true]{background:#86633a;outline:1px solid #ebd29c}#astral-d16u-status{display:block;font-size:11px;line-height:1.4;margin-top:7px;color:#f8e1b5}';
 document.head.append(css);
 controls=document.createElement('section');controls.id='astral-d16u';
 const title=document.createElement('strong');title.textContent=tr('Kasvojen ilmeet','Facial expressions');
 const moods=document.createElement('div');moods.className='d16u-options';
 for(const [id,name] of Object.entries(MOODS)){
  const b=document.createElement('button');b.type='button';b.dataset.mood=id;b.textContent=tr(name[0],name[1]);
  b.addEventListener('click',()=>set('mood',id));moods.append(b);
 }
 const hairTitle=document.createElement('strong');hairTitle.textContent=tr('Hiusten liike','Hair motion');
 const hairs=document.createElement('div');hairs.className='d16u-options';
 for(const [id,name] of Object.entries(HAIR)){
  const b=document.createElement('button');b.type='button';b.dataset.hair=id;b.textContent=tr(name[0],name[1]);
  b.addEventListener('click',()=>set('hair',id));hairs.append(b);
 }
 const status=document.createElement('span');status.id='astral-d16u-status';status.setAttribute('role','status');
 controls.append(title,moods,hairTitle,hairs,status);
 const close=parent.lastElementChild;
 if(close&&close.parentElement===parent)parent.insertBefore(controls,close);else parent.append(controls);
 panelReady=true;refresh();return true;
}
function boot(){
 if(install())return;
 if(observer)return;
 observer=new MutationObserver(()=>{if(install()){observer.disconnect();observer=null;}});
 observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralAssistantExpressionD16U=Object.freeze({version:'D16U',apply,set,install,status:()=>({ready:panelReady,mood,hair,frames:changed})});
})();