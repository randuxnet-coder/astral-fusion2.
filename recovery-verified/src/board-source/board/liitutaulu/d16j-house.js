/* Astral D16J — discoverable native room library and editable three-floor house sketch. */
(()=>{'use strict';if(window.AstralHouseFloorsD16J)return;
const fi=document.documentElement.lang!=='en',tr=(a,b)=>fi?a:b;
const floorRooms={
 kellari:['cellar','garage','sauna','washroom','utility','technical'],
 keskikerros:['hall','living','kitchen','study','wc-down'],
 yläkerta:['upper-landing','bedroom','wardrobe-room','child-one','child-two','wc-up']
};
const height={kellari:-.79,keskikerros:0,yläkerta:.79};
const storage='astral.house.layout.d16j.v1';
let installed=false,busy=false,last=null;
const library=()=>window.AstralHouseObjectsD16B,bridge=()=>window.AstralAnimationBridge,transformer=()=>window.AstralK055NScene;
function existing(){return library()?.records?.()||[]}
function line(name,pts,color='#c7b189'){return {name,shape:'line',points:pts,edges:pts.slice(1).map((_,i)=>[i,i+1]),color}}
function stairParts(low,high,tag){
 const x=2.14,y0=height[low]-.26,y1=height[high]-.26,out=[],N=10;
 for(let j=0;j<=N;j++){
  const q=j/N,y=y0+(y1-y0)*q,z=-.56+q*1.13;
  out.push(line(tag+' '+tr('askelma ','step ')+(j+1),[[x-.18,y,z],[x+.18,y,z]],'#e7cb92'));
  if(j>0)out.push(line(tag+' '+tr('nousu ','riser ')+j,[[x,y,z],[x,y0+(y1-y0)*(j-1)/N,-.56+(j-1)/N*1.13]],'#a9c8d4'));
 }
 for(const a of [-1,1])out.push(line(tag+' '+tr('kaide','rail')+a,[[x+a*.19,y0+.25,-.56],[x+a*.19,y1+.25,.57]],'#bed5df'));
 return out;
}
function load(){try{return JSON.parse(localStorage.getItem(storage)||'null')}catch(_){return null}}
function status(){return{installed,busy,last,rooms:existing().filter(r=>r.category==='rooms').length,stored:load()}}
function inform(s){const e=document.getElementById('astral-d16j-status');if(e)e.textContent=s}
function moveActor(id,target){
 const b=bridge(),n=transformer(),origin=b?.actorCenter?.(id);
 if(!b?.selectActor||!n?.preview||!Array.isArray(origin)||!origin.every(Number.isFinite))return {ok:false,reason:'XYZ'};
 const d=target.map((v,i)=>v-origin[i]);
 if(d.some(x=>!Number.isFinite(x)||Math.abs(x)>9.5))return {ok:false,reason:'distance'};
 if(!b.selectActor(id))return {ok:false,reason:'selection'};
 const r=n.preview({dx:d[0],dy:d[1],dz:d[2],degrees:0,scale:1,axis:'y'});
 if(!r?.ok){n.cancel?.();return{ok:false,reason:r?.reason||'preview'};}
 if(!n.commit()){n.cancel?.();return{ok:false,reason:'commit'};}
 return{ok:true};
}
async function build(){
 if(busy)return{ok:false,reason:'busy'};
 if(document.body.id!=='astral-3d-active')return{ok:false,reason:'3d-not-open'};
 const H=library(),B=bridge();
 if(!H?.insert||!B?.insertCharacter||!transformer()?.preview)return{ok:false,reason:'native-tools-missing'};
 busy=true;
 const btn=document.getElementById('astral-d16j-build');if(btn)btn.disabled=true;
 let created=0,skipped=0,stairs=0,errors=[];
 try{
  for(const [floor,types] of Object.entries(floorRooms)){
   for(let i=0;i<types.length;i++){
    const id=types[i];
    if(existing().some(e=>e.category==='rooms'&&e.type===id)){skipped++;continue;}
    const r=H.insert(id,'workspace');
    if(!r?.ok){errors.push(id+':'+(r?.reason||'insert'));continue;}
    const target=[(i%3-1)*1.32,height[floor],(Math.floor(i/3)-.5)*1.55];
    const m=moveActor(r.record.actorId,target);
    if(!m.ok){errors.push(id+':'+m.reason);continue;}
    created++;
    inform(tr('Huoneita luotu ','Rooms created ')+created+'/17');
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
  }
  const saved=load(),already=Array.isArray(saved?.stairs)?saved.stairs.slice():[];
  const sections=[['kellari','keskikerros'],['keskikerros','yläkerta']];
  for(let i=0;i<sections.length;i++){
   if(already.includes(i))continue;
   const [low,high]=sections[i],label=tr('Portaat ','Stairs ')+low+' → '+high;
   const selection=B.insertCharacter(stairParts(low,high,label),label);
   if(selection?.id){already.push(i);stairs++;}
   else errors.push('portaat:'+i+':capacity');
  }
  const record={version:'D16J',stairs:already,savedAt:Date.now()};
  try{localStorage.setItem(storage,JSON.stringify(record))}catch(_){}
  window.AstralRoomFollowD16I?.refresh?.();
  last={created,skipped,stairs,errors,at:record.savedAt};
  inform(tr('Valmis: ','Completed: ')+created+tr(' uutta huonetta, ',' new rooms, ')+skipped+
    tr(' olemassa, ',' existing, ')+stairs+tr(' porrasta.',' stairways.')+
    (errors.length?' '+tr('Huomautukset: ','Notes: ')+errors.slice(0,3).join(', '):''));
  return{ok:errors.length===0,...last};
 }catch(e){
  errors.push(String(e?.message||e));last={created,skipped,stairs,errors,at:Date.now()};
  inform(tr('Rakentaminen keskeytyi: ','Build interrupted: ')+errors.at(-1));
  return{ok:false,...last};
 }finally{busy=false;if(btn)btn.disabled=false;}
}
function install(){
 if(installed)return true;
 const header=document.getElementById('astral-d16h-head'),
  toggle=document.getElementById('astral-d16c-quick-toggle'),
  tray=document.getElementById('astral-d16h-menu'),
  original=document.getElementById('astral-d16b-launch'),
  dialog=document.getElementById('astral-d16b-dialog');
 if(!header||!toggle||!tray||!original||!dialog)return false;
 const css=document.createElement('style');
 css.id='astral-d16j-style';
 css.textContent=[
 '#astral-d16h-head{gap:5px!important}',
 '#astral-d16h-head>#astral-d16d-open,#astral-d16h-head>#astral-d16c-quick-toggle{min-width:0!important;width:auto!important;max-width:none!important;flex:1 1 0!important;padding:7px 2px!important;font-size:12px!important}',
 '#astral-d16h-head>#astral-d16b-launch{min-width:0!important;max-width:none!important;width:auto!important;flex:1 1 0!important;min-height:43px!important;height:auto!important;position:static!important;transform:none!important;margin:0!important;padding:7px 2px!important;font:600 12px system-ui!important;box-sizing:border-box!important;white-space:nowrap!important;pointer-events:auto!important}',
 '#astral-d16h-menu>#astral-d16j-menu{min-height:42px!important;width:100%!important;max-width:none!important;border:1px solid #c6a775;border-radius:8px;color:#f8edcc;background:#31516a;font:600 12px system-ui}',
 '#astral-d16j-shade[hidden]{display:none!important}',
 '#astral-d16j-quick{border:1px solid #c5a86f;border-radius:8px;background:#244358;padding:9px;margin:8px 0 12px}',
 '#astral-d16j-quick p{font:12px/1.4 system-ui;margin:6px 0;color:#dce4ea}',
 '#astral-d16j-build{border:1px solid #d0ae75;border-radius:8px;background:#846b3e;color:#fff;padding:8px 12px;font:600 13px system-ui}',
 '#astral-d16j-status{font:12px/1.4 system-ui;overflow-wrap:anywhere}'
 ].join('');
 document.head.append(css);
 original.textContent=tr('🏠 Huoneet','🏠 Rooms');
 original.setAttribute('aria-label',tr('Avaa huoneet ja kalusteet','Open rooms and furniture'));
 header.insertBefore(original,toggle);
 // Reuse the existing library DOM with a stable, compact mobile overlay,
 // avoiding a browser-native modal layer fighting with the WebGL canvas.
 const shade=document.createElement('div');shade.id='astral-d16j-shade';shade.hidden=true;
 shade.style.cssText='position:fixed;inset:0;z-index:40000;background:#000b;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box';
 shade.append(dialog);document.body.append(shade);
 dialog.style.cssText+=';display:block;position:relative;inset:auto;z-index:1;margin:auto;max-height:82dvh;box-sizing:border-box';
 const hide=()=>{shade.hidden=true;dialog.removeAttribute('open');};
 original.onclick=event=>{event?.stopImmediatePropagation?.();event?.stopPropagation?.();event?.preventDefault?.();shade.hidden=false;dialog.setAttribute('open','');};
 shade.addEventListener('click',event=>{if(event.target===shade)hide();});
 dialog.addEventListener('close',()=>{shade.hidden=true;});
 dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();hide();}});

 const item=document.createElement('button');item.id='astral-d16j-menu';item.type='button';
 item.textContent=tr('🏠 Huoneet ja kalusteet','🏠 Rooms and furniture');
 item.onclick=event=>{event?.stopPropagation?.();window.AstralMenusD16H?.close?.();original.onclick?.();};
 tray.prepend(item);
 const section=document.createElement('section');section.id='astral-d16j-quick';
 const heading=document.createElement('strong');heading.textContent=tr('Talon kolme kerrosta','Three-floor house');
 const desc=document.createElement('p');desc.textContent=tr('Lisää 17 erikseen muokattavaa huonetta kolmeen tasoon ja kaksi 3D-porrasyhteyttä. Nykyisiä huoneita ei siirretä eikä poisteta. Oviaukkojen ääriviivat ovat huonemallien osia; kyseessä on tilaluonnos, ei rakennussuunnitelma.',
 'Create 17 individually editable rooms on three levels and two native 3D stairway groups. Existing rooms remain untouched. Door-opening outlines are parts of the room models; this is a spatial concept, not a construction plan.');
 const button=document.createElement('button');button.id='astral-d16j-build';button.type='button';
 button.textContent=tr('Rakenna 3 kerrosta','Build 3 floors');button.onclick=()=>{build();};
 const note=document.createElement('p');note.id='astral-d16j-status';note.setAttribute('aria-live','polite');
 note.textContent=tr('Rakentaminen alkaa vasta painikkeesta.','Construction begins only after pressing the button.');
 section.append(heading,desc,button,note);
 const title=dialog.querySelector('h3');
 if(title)title.insertAdjacentElement('afterend',section);else dialog.prepend(section);
 installed=true;return true;
}
function start(){if(install())return;let count=0;const check=()=>{if(install()||++count>35)return;requestAnimationFrame(check);};requestAnimationFrame(check);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.AstralHouseFloorsD16J=Object.freeze({version:'D16J',install,build,status});
})();