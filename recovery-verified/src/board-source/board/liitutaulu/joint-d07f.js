/* Astral D07f — editable XYZ part/joint motion channels. No second canvas or source edits.
   One-finger recording captures part angular keyframes; native dragon uses its joint hierarchy. */
(()=>{'use strict';
if(window.AstralJointD07f)return;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const mean=points=>[0,1,2].map(j=>points.reduce((sum,p)=>sum+p[j],0)/points.length);
const copy=a=>JSON.parse(JSON.stringify(a));
const angularLimit=100,MAX_TRACKS=18,MAX_KEYS=48;
let stage=null,canvas=null,armed=null,drag=null,axis='z';
function sanitizeTracks(raw){
 if(!Array.isArray(raw))return [];
 const result=[],seen=new Set();
 for(const row of raw.slice(0,MAX_TRACKS*2)){
  if(!row||typeof row.partId!=='string'||!row.partId||row.partId.length>210||!['x','y','z'].includes(row.axis))continue;
  const id=row.partId+'|'+row.axis;if(seen.has(id))continue;
  if(!Array.isArray(row.keys)||row.keys.length<2||row.keys.length>MAX_KEYS)continue;
  const keys=[];let validKeys=true;
  for(const k of row.keys){
   if(!Number.isFinite(k?.t)||!Number.isFinite(k?.deg)||k.t<0||k.t>12||Math.abs(k.deg)>angularLimit||
      (keys.length&&k.t<=keys[keys.length-1].t)){validKeys=false;break;}
   keys.push({t:+k.t.toFixed(3),deg:+k.deg.toFixed(3)});
  }
  if(!validKeys||keys[0].t!==0)continue;
  seen.add(id);result.push({partId:row.partId,axis:row.axis,keys,loop:row.loop===true});
  if(result.length>=MAX_TRACKS)break;
 }
 return result;
}
function sample(track,seconds){
 const keys=track?.keys;if(!keys?.length||!Number.isFinite(seconds))return 0;
 const end=keys[keys.length-1].t;
 const t=track.loop&&end>.01?((seconds%end)+end)%end:clamp(seconds,0,end);
 if(t<=keys[0].t)return keys[0].deg;
 for(let i=1;i<keys.length;i++)if(t<=keys[i].t){
  const a=keys[i-1],b=keys[i],v=(t-a.t)/(b.t-a.t);
  const eased=v*v*(3-2*v);return a.deg+(b.deg-a.deg)*eased;
 }
 return keys[keys.length-1].deg;
}
function rotate(q,pivot,axis,angle){
 const a=Array.isArray(axis)?axis:{x:[1,0,0],y:[0,1,0],z:[0,0,1]}[axis],s=Math.sin(angle),c=Math.cos(angle),v=q.map((n,i)=>n-pivot[i]);
 const cross=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]];
 const dot=a.reduce((n,x,i)=>n+x*v[i],0);
 return v.map((x,i)=>pivot[i]+x*c+cross[i]*s+a[i]*dot*(1-c));
}
function role(p,bindings){return window.AstralCharacterMotionD07c?.roleFor?.(p,bindings)||'none';}
function pivot(part,roleName,parts){
 const points=part.points,lo=Math.min(...points.map(p=>p[1])),hi=Math.max(...points.map(p=>p[1]));
 const body=parts.find(p=>['torso','belly'].includes(role(p))&&p.points.length>0);
 const bodyCenter=body?mean(body.points):null;
 if(roleName==='tail'&&bodyCenter){return points.reduce((a,b)=>Math.hypot(...a.map((v,i)=>v-bodyCenter[i]))<Math.hypot(...b.map((v,i)=>v-bodyCenter[i]))?a:b).slice()}
 const y=/(ear|head)/.test(roleName)?lo:/(arm|thigh|shin|foot)/.test(roleName)?hi:null;
 if(y===null)return mean(points);
 const near=points.filter(p=>Math.abs(p[1]-y)<=Math.max(1e-5,(hi-lo)*.09));
 return mean(near.length?near:points);
}
function includesChild(owner,part,roles,bindings){
 const o=role(owner,bindings),r=role(part,bindings);
 if(owner.sourceId===part.sourceId)return true;
 if(o==='head')return ['face','left-ear','right-ear','left-ear-inner','right-ear-inner'].includes(r);
 if(o==='left-ear')return r==='left-ear-inner';
 if(o==='right-ear')return r==='right-ear-inner';
 return false;
}
function pose(parts,entry,time){
 if(!Array.isArray(parts)||!entry||!Number.isFinite(time))return {ok:false};
 const tracks=sanitizeTracks(entry.jointTracks);if(!tracks.length)return {ok:true,animated:0};
 const bindings=entry.motionBindings||{},native=window.AstralDragonJoints;
 // Head before ear so attached face/ear geometry receives both transformations.
 const priority=r=>r==='head'?0:r==='left-ear'||r==='right-ear'?1:2;
 tracks.sort((a,b)=>{const pa=parts.find(p=>p.sourceId===a.partId),pb=parts.find(p=>p.sourceId===b.partId);
  return priority(role(pa||{},bindings))-priority(role(pb||{},bindings));});
 let changed=0;
 for(const track of tracks){
  const part=parts.find(p=>p.sourceId===track.partId&&Array.isArray(p.points)&&p.points.length&&p.points.every(valid));
  if(!part)continue;
  const degrees=sample(track,time);if(Math.abs(degrees)<1e-8)continue;
  const name=part.libraryModel==='astral-dragon-d01'?part.sourceId?.match(/^dragon-[a-f0-9-]{36}-(.+)$/)?.[1]:'';
  // Dragon has true connected wing/leg/tail/neck descendants and membranes.
  if(part.libraryModel==='astral-dragon-d01'&&native?.prepareFree&&/^(neck\d+|skull|humerus[LR]|forearm[LR]|digit[LR]\d|tail\d+|(?:fore|hind)[LR](?:upper|lower|foot)|spine)$/.test(name)){
   const change=native.prepareFree(parts,name,{x:[1,0,0],y:[0,1,0],z:[0,0,1]}[track.axis],degrees*Math.PI/180,rotate);
   if(change?.changes?.length){for(const c of change.changes)c.p.points=c.points;if(change.orientation)change.part.jointQuaternion=change.orientation;changed+=change.changes.length;continue;}
  }
  const r=role(part,bindings),hinge=pivot(part,r,parts),angle=degrees*Math.PI/180;
  // For imported unrigged shapes rotation is local to the part; no inferred hierarchy.
  const followers=parts.filter(p=>p.sourceId&&Array.isArray(p.points)&&p.points.every(valid)&&includesChild(part,p,r,bindings));
  for(const p of followers){p.points=p.points.map(q=>rotate(q,hinge,track.axis,angle));changed++;}
 }
 return {ok:true,animated:changed};
}
function status(){return {armed:!!armed,dragging:!!drag,axis,partId:drag?.partId||null};}
function selectAxis(next){if(!['x','y','z'].includes(next)||drag)return false;axis=next;return true;}
function previewOriginal(){if(armed?.context?.entry?.()?.id===armed.owner&&armed.original){armed.context.preview?.(armed.original,0);}}
function cancel(){if(!armed)return false;previewOriginal();armed=null;drag=null;canvas?.classList.remove('astral-d07f-joint');window.AstralJointD07g?.clear?.();return true;}
function start(context){
 if(armed){cancel();return false;}
 const e=context?.entry?.(),b=window.AstralAnimationBridge;
 if(!e||!b?.resolve?.(e.id)||!b?.partCenters?.(e.id)?.length){context?.notify?.(tr('Valitse ensin hahmo.','Choose a character first.'));return false;}
 context.stop?.();const original=sanitizeTracks(e.jointTracks);
 armed={owner:e.id,original,context};window.AstralJointD07g?.clear?.();canvas?.classList.add('astral-d07f-joint');
 context.notify?.(tr('Koske korvaan, tassuun, siipeen tai muuhun osaan ja vedä.','Touch an ear, paw, wing or another part, then drag.'));
 return true;
}
function candidate(e){return armed&&canvas&&(e.target===canvas||canvas.contains(e.target))&&!(e.pointerType==='mouse'&&e.button!==0)}
function swallow(e){e.preventDefault();e.stopImmediatePropagation();}
function pointerDown(e){
 if(!candidate(e))return;swallow(e);
 if(drag){cancel();return;}
 const b=window.AstralAnimationBridge;
 const target=window.AstralJointD07g?.pick?.(armed.owner,e.clientX,e.clientY,e.pointerType)||null;
 if(!target){armed.context.notify?.(tr('Kosketa yhtä hahmon osaa.','Touch a part of the character.'));return;}
 window.AstralJointD07g?.select?.(armed.owner,target.sourceId);
 drag={id:e.pointerId,partId:target.sourceId,startX:e.clientX,startY:e.clientY,startedAt:e.timeStamp,keys:[{t:0,deg:0}],moved:false};
 armed.context.notify?.(tr('Liikutat osaa: ','Moving part: ')+target.name);
 try{canvas.setPointerCapture?.(e.pointerId)}catch{}
}
function pointerMove(e){
 if(!drag||drag.id!==e.pointerId)return;swallow(e);
 const elapsed=clamp((e.timeStamp-drag.startedAt)/1000,0,12),dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
 if(Math.hypot(dx,dy)<7&&!drag.moved)return;
 const deg=clamp((dx-dy)*.65,-angularLimit,angularLimit),t=+clamp(Math.max(.05,elapsed),.05,12).toFixed(3);
 const last=drag.keys[drag.keys.length-1];
 if(drag.keys.length<MAX_KEYS&&t>last.t+.035&&(Math.abs(deg-last.deg)>1.3||t-last.t>.3))drag.keys.push({t,deg:+deg.toFixed(2)});
 else if(t>last.t&&last.t!==0){last.t=t;last.deg=+deg.toFixed(2)};
 drag.moved=true;
 const tracks=armed.original.filter(x=>x.partId!==drag.partId||x.axis!==axis);
 tracks.push({partId:drag.partId,axis,keys:drag.keys.map(k=>({...k})),loop:false});
 armed.context.preview?.(sanitizeTracks(tracks),t);
}
function pointerEnd(e){
 if(!drag||e.pointerId!==drag.id)return;swallow(e);
 if(e.type==='pointercancel'){cancel();return;}
 const d=drag,context=armed?.context;
 if(!d.moved||d.keys.length<2){cancel();return;}
 const tracks=armed.original.filter(x=>x.partId!==d.partId||x.axis!==axis);
 tracks.push({partId:d.partId,axis,keys:d.keys.map(k=>({...k})),loop:false});
 window.AstralJointD07g?.remember?.(armed.owner,armed.original,tracks);
 armed=null;drag=null;canvas?.classList.remove('astral-d07f-joint');
 context.commit?.(sanitizeTracks(tracks));context.seek?.(0);
 context.notify?.(tr('Nivelen liike tallennettu. Voit muokata sitä aikajanalla.','Joint motion saved. Edit it on the timeline.'));
 context.refreshPanel?.();
}
function install(root,viewport){
 if(!root||!viewport||canvas)return false;
 stage=root;canvas=viewport;
 for(const [event,fn] of [['pointerdown',pointerDown],['pointermove',pointerMove],['pointerup',pointerEnd],['pointercancel',pointerEnd]])stage.addEventListener(event,fn,true);
 const st=document.createElement('style');st.textContent='#astral-3d-canvas.astral-d07f-joint{touch-action:none!important;cursor:crosshair}';document.head.append(st);
 return true;
}
function renderControls(parent,context){
 const e=context?.entry?.(),create=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b};
 const desc=document.createElement('p');desc.className='anim-note';desc.textContent=tr('Nivelen nauhoitus tallentuu samaan kohtaukseen. Alkuperäistä hahmoa ei muokata.','Recorded joint animation is saved with this scene, not into the base model.');parent.append(desc);
 if(!e)return;
 const list=sanitizeTracks(e.jointTracks),parts=context.parts?.(e.id)||[];
 for(const track of list){
  const row=document.createElement('div');row.className='anim-library';
  const name=parts.find(p=>p.sourceId===track.partId)?.name||track.partId;
  const label=document.createElement('span');label.textContent=name+' · '+track.axis.toUpperCase()+' · '+track.keys.length+tr(' pistettä',' keys');row.append(label);
  row.append(create(track.loop?tr('Toisto ✓','Loop ✓'):tr('Toista liike','Repeat motion'),()=>context.update?.(list.map(x=>x===track?{...x,loop:!x.loop}:x))));
  row.append(create(tr('Poista','Delete'),()=>context.update?.(list.filter(x=>x!==track))));parent.append(row);
 }
 if(!list.length){const info=document.createElement('p');info.className='anim-note';info.textContent=tr('Ei vielä nauhoitettuja niveliä. Avaa Leiki ja valitse Liikuta osaa.','No joint recordings yet. Open Play and choose Move a part.');parent.append(info);}
 window.AstralJointD07g?.renderControls?.(parent,context);
}
window.AstralJointD07f=Object.freeze({version:'D07f',sanitizeTracks,sample,pose,install,start,cancel,status,selectAxis,renderControls});
})();