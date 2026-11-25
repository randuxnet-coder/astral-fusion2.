/* Astral D07g — unified mobile joint picking, a real XYZ selection marker,
   reversible edit history, and detailed edits of the SAME D07f joint tracks.
   This layer owns no canvas, network or separate persistent animation model. */
(()=>{'use strict';
if(window.AstralJointD07g)return;
const hist=new Map(),MAX_HISTORY=14,MAX_OWNERS=12;
let chosen=null;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clone=x=>JSON.parse(JSON.stringify(x));
const getTracks=x=>window.AstralJointD07f?.sanitizeTracks?.(x)||[];
const equal=(a,b)=>JSON.stringify(getTracks(a))===JSON.stringify(getTracks(b));
function remember(owner,before,after){
 if(typeof owner!=='string'||!owner||equal(before,after))return false;
 if(!hist.has(owner)){if(hist.size>=MAX_OWNERS)hist.delete(hist.keys().next().value);hist.set(owner,{past:[],future:[]});}
 const h=hist.get(owner);h.past.push({before:getTracks(before),after:getTracks(after)});
 if(h.past.length>MAX_HISTORY)h.past.shift();h.future=[];return true;
}
function canUndo(owner,current){const p=hist.get(owner)?.past||[];return p.length>0&&equal(p[p.length-1].after,current);}
function canRedo(owner,current){const p=hist.get(owner)?.future||[];return p.length>0&&equal(p[p.length-1].before,current);}
function undo(owner,current){if(!canUndo(owner,current))return null;const h=hist.get(owner),e=h.past.pop();h.future.push(e);return clone(e.before);}
function redo(owner,current){if(!canRedo(owner,current))return null;const h=hist.get(owner),e=h.future.pop();h.past.push(e);return clone(e.after);}
function pick(owner,x,y,pointerType){
 const limit=pointerType==='mouse'?27:44;
 return window.AstralAnimationBridge?.partPickAt?.(owner,x,y,limit)||null;
}
function select(owner,partId){
 if(typeof owner!=='string'||typeof partId!=='string')return false;
 chosen={owner,partId};window.AstralAnimationBridge?.invalidate?.();return true;
}
function clear(){if(!chosen)return;chosen=null;window.AstralAnimationBridge?.invalidate?.();}
function status(){return chosen?{...chosen}:null;}
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const v=(axis,sign,rad)=>[0,1,2].map(i=>i===axis?sign*rad:0);
function polygons(){
 if(!chosen)return [];
 const c=window.AstralAnimationBridge?.partCenters?.(chosen.owner)?.find(p=>p.sourceId===chosen.partId)?.point;
 if(!Array.isArray(c)||c.length!==3||!c.every(Number.isFinite))return [];
 const r=.074,verts=[add(c,v(0,1,r)),add(c,v(0,-1,r)),add(c,v(1,1,r)),add(c,v(1,-1,r)),add(c,v(2,1,r)),add(c,v(2,-1,r))];
 const faces=[[0,2,4],[4,2,1],[1,2,5],[5,2,0],[4,3,0],[1,3,4],[5,3,1],[0,3,5]],color=[1,.77,.14];
 return faces.map(indices=>({v:indices.map(i=>verts[i]),c:color}));
}
function renderControls(parent,ctx){
 const entry=ctx?.entry?.();if(!entry)return;
 const tracks=getTracks(entry.jointTracks),control=(text,cb)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=cb;return b;};
 const row=document.createElement('div');row.className='anim-library';parent.append(row);
 const back=control(tr('↶ Kumoa nivelmuutos','↶ Undo joint edit'),()=>{const next=undo(entry.id,entry.jointTracks);if(next!==null)ctx?.update?.(next,{recordHistory:false});});
 const forward=control(tr('↷ Tee uudelleen','↷ Redo'),()=>{const next=redo(entry.id,entry.jointTracks);if(next!==null)ctx?.update?.(next,{recordHistory:false});});
 back.disabled=!canUndo(entry.id,entry.jointTracks);forward.disabled=!canRedo(entry.id,entry.jointTracks);row.append(back,forward);
 if(!tracks.length)return;
 const details=document.createElement('details');details.className='anim-joint-key-editor';parent.append(details);
 const summary=document.createElement('summary');summary.textContent=tr('Muokkaa nivelen avainruutua','Edit a joint keyframe');details.append(summary);
 const choose=document.createElement('select');choose.setAttribute('aria-label',tr('Nivelkanava','Joint channel'));details.append(choose);
 const parts=ctx.parts?.(entry.id)||[];
 tracks.forEach((track,i)=>{const name=parts.find(p=>p.sourceId===track.partId)?.name||track.partId;choose.add(new Option(name+' · '+track.axis.toUpperCase(),String(i)));});
 const keyChoice=document.createElement('select');keyChoice.setAttribute('aria-label',tr('Avainruutu','Keyframe'));details.append(keyChoice);
 const angleRow=document.createElement('label');angleRow.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px';
 angleRow.append(document.createTextNode(tr('Kulma','Angle')));
 const range=document.createElement('input');range.type='range';range.min='-100';range.max='100';range.step='1';range.style.cssText='flex:1 1 130px;min-width:110px';
 const value=document.createElement('output');angleRow.append(range,value);details.append(angleRow);
 const timeRow=document.createElement('label');timeRow.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px';
 timeRow.append(document.createTextNode(tr('Aika','Time')));
 const timeRange=document.createElement('input');timeRange.type='range';timeRange.min='0';timeRange.max='12';timeRange.step='.01';timeRange.style.cssText='flex:1 1 130px;min-width:110px';
 const timeValue=document.createElement('output');timeRow.append(timeRange,timeValue);details.append(timeRow);
 const help=document.createElement('p');help.className='anim-note';help.textContent=tr('Säädä valitun avainruudun kulmaa tai aikaa. Muut saman hahmon kanavat säilyvät.','Adjust the selected keyframe angle or time; other channels remain intact.');details.append(help);
 let index=0,ki=0;
 function showKeys(){index=Number(choose.value)||0;keyChoice.replaceChildren();tracks[index].keys.forEach((key,j)=>keyChoice.add(new Option((j+1)+'. '+key.t.toFixed(2)+' s',String(j))));ki=Math.min(ki,tracks[index].keys.length-1);keyChoice.value=String(ki);showOne();}
 function showOne(){ki=Number(keyChoice.value)||0;const keys=tracks[index].keys,k=keys[ki];range.value=String(k.deg);value.textContent=k.deg+'°';
  timeRange.min=ki===0?'0':String(Math.ceil((keys[ki-1].t+.011)*100)/100);
  timeRange.max=ki===0?'0':ki===keys.length-1?'12':String(Math.floor((keys[ki+1].t-.011)*100)/100);
  timeRange.disabled=ki===0||Number(timeRange.max)<=Number(timeRange.min);
  timeRange.value=String(k.t);timeValue.textContent=k.t.toFixed(2)+' s';}
 choose.onchange=()=>{ki=0;showKeys();};keyChoice.onchange=showOne;
 range.oninput=()=>{value.textContent=range.value+'°';};timeRange.oninput=()=>{timeValue.textContent=Number(timeRange.value).toFixed(2)+' s';};
 function apply(field,number){const next=getTracks(entry.jointTracks);const i=Number(choose.value)||0,j=Number(keyChoice.value)||0;
  if(!next[i]||!next[i].keys[j])return;
  if(field==='t'){if(j===0)return;const before=next[i].keys[j-1].t,after=next[i].keys[j+1]?.t??12.01;if(number<=before||number>=after)return;}
  next[i].keys[j][field]=number;ctx.update?.(next);}
 range.onchange=()=>apply('deg',Number(range.value));timeRange.onchange=()=>apply('t',Number(timeRange.value));
 choose.value='0';showKeys();
}
window.AstralJointD07g=Object.freeze({version:'D07g',remember,canUndo,canRedo,undo,redo,pick,select,clear,status,polygons,renderControls});
})();