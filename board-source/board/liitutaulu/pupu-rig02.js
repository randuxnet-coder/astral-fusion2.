/* Astral PUPU-02 — non-destructive XYZ joint posing preview.
 * Depends on PUPU-01. It never writes to the production draft or old rabbit.
 */
(()=>{'use strict';
if(window.AstralPupuRig02)return;
const FI=document.documentElement.lang!=='en',tr=(fi,en)=>FI?fi:en;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rad=d=>d*Math.PI/180;
const V=(x,y,z)=>[x,y,z];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a)||1;
const unit=a=>a.map(v=>v/norm(a));
const rotate=(p,pivot,axis,angle)=>{
 const v=sub(p,pivot),u=unit(axis),c=Math.cos(angle),s=Math.sin(angle);
 return add(pivot,add(v.map(x=>x*c),add(cross(u,v).map(x=>x*s),u.map(x=>x*dot(u,v)*(1-c)))));
};
const JOINTS=[
 {id:'neck',label:['Niska','Neck'],pivot:[0,.72,.54],axis:[1,0,0],roots:['skull-base'],markers:['skull','jaw'],min:-35,max:35},
 {id:'shoulder-L',label:['Vasen olkapää','Left shoulder'],pivot:[-.205,.62,.38],axis:[0,0,1],roots:['humerus-L'],markers:['elbow-L','wrist-L'],min:-75,max:75},
 {id:'elbow-L',label:['Vasen kyynärpää','Left elbow'],pivot:[-.255,.39,.43],axis:[0,0,1],roots:['radius-ulna-L'],markers:['wrist-L'],min:-110,max:10},
 {id:'shoulder-R',label:['Oikea olkapää','Right shoulder'],pivot:[.205,.62,.38],axis:[0,0,1],roots:['humerus-R'],markers:['elbow-R','wrist-R'],min:-75,max:75},
 {id:'elbow-R',label:['Oikea kyynärpää','Right elbow'],pivot:[.255,.39,.43],axis:[0,0,1],roots:['radius-ulna-R'],markers:['wrist-R'],min:-110,max:10},
 {id:'hip-L',label:['Vasen lonkka','Left hip'],pivot:[-.17,.55,-.43],axis:[0,0,1],roots:['femur-L'],markers:['knee-L','hock-L','ankle-L'],min:-55,max:65},
 {id:'knee-L',label:['Vasen polvi','Left knee'],pivot:[-.275,.31,-.27],axis:[0,0,1],roots:['tibia-fibula-L'],markers:['hock-L','ankle-L'],min:-110,max:10},
 {id:'hip-R',label:['Oikea lonkka','Right hip'],pivot:[.17,.55,-.43],axis:[0,0,1],roots:['femur-R'],markers:['knee-R','hock-R','ankle-R'],min:-55,max:65},
 {id:'knee-R',label:['Oikea polvi','Right knee'],pivot:[.275,.31,-.27],axis:[0,0,1],roots:['tibia-fibula-R'],markers:['hock-R','ankle-R'],min:-110,max:10},
 {id:'ear-L',label:['Vasen korva','Left ear'],pivot:[-.085,.96,.77],axis:[0,0,1],roots:['ear-base-L'],markers:['ear-mid-L'],min:-65,max:65},
 {id:'ear-R',label:['Oikea korva','Right ear'],pivot:[.085,.96,.77],axis:[0,0,1],roots:['ear-base-R'],markers:['ear-mid-R'],min:-65,max:65},
 {id:'tail-root',label:['Hännän tyvi','Tail base'],pivot:[0,.60,-.65],axis:[1,0,0],roots:['tail-tip'],markers:['tail-end'],min:-45,max:45}
];
function descendants(bones,roots){
 const ids=new Set(roots),byParent=new Map();
 for(const b of bones){if(!byParent.has(b.parent))byParent.set(b.parent,[]);byParent.get(b.parent).push(b.id);}
 let changed=true;while(changed){changed=false;for(const id of [...ids])for(const child of byParent.get(id)||[])if(!ids.has(child)){ids.add(child);changed=true;}}
 return ids;
}
function pose(angle,jointId){
 const base=window.AstralPupuSkeleton01?.build?.();
 if(!base)throw Error('PUPU-01 not loaded');
 const spec=JOINTS.find(j=>j.id===jointId);if(!spec)throw Error('Unknown joint');
 const deg=clamp(Number(angle)||0,spec.min,spec.max),a=rad(deg);
 const boneIds=descendants(base.bones,spec.roots);
 const markerIds=new Set(spec.markers);
 const transform=p=>rotate(p,spec.pivot,spec.axis,a).map(v=>+v.toFixed(5));
 const bones=base.bones.map(b=>boneIds.has(b.id)?{...b,start:transform(b.start),end:transform(b.end)}:b);
 const strokes=base.strokes.map(s=>{
  if(s.pupuBoneId&&boneIds.has(s.pupuBoneId))return {...s,points:s.points.map(transform)};
  if(s.pupuJointId&&markerIds.has(s.pupuJointId))return {...s,points:s.points.map(transform)};
  return s;
 });
 return {bones,joints:base.joints.map(j=>markerIds.has(j.id)?{...j,position:transform(j.position)}:j),strokes,jointId,angle:deg,
  validation:{finite:strokes.every(s=>s.points.every(p=>p.length===3&&p.every(Number.isFinite))),
   edges:strokes.every(s=>s.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<s.points.length))),
   movedBones:boneIds.size}};
}
let panel,select,slider,value,notice,insertButton;
function say(t){if(notice)notice.textContent=t;}
function render(){
 const spec=JOINTS.find(j=>j.id===select.value)||JOINTS[0],deg=Number(slider.value);
 value.textContent=deg+'°';
 insertButton.disabled=deg===0;
}
function addPose(){
 try{
  const result=pose(Number(slider.value),select.value);
  if(!result.validation.finite||!result.validation.edges)throw Error('XYZ validation failed');
  const bridge=window.AstralAnimationBridge;
  if(!window.AstralBoard3D?.getStatus?.().active||!bridge?.insertCharacter)
   throw Error(tr('Avaa ensin 3D-työpöytä.','Open the 3D workspace first.'));
  const inserted=bridge.insertCharacter(result.strokes,
   tr('Pupu · nivelasento ','Rabbit · joint pose ')+result.jointId+' '+result.angle+'°');
  if(!inserted?.id)throw Error(tr('3D-työpöytä ei hyväksynyt asentoa.','3D workspace did not accept the pose.'));
  bridge.selectActor?.(inserted.id);
  say(tr('Asentonäyte lisätty. Muokattuja luusegmenttejä: ','Pose preview added. Modified bone segments: ')+result.validation.movedBones+'. '+tr('Alkuperäinen luuranko säilyi.','Original skeleton preserved.'));
 }catch(e){say(tr('Asentoa ei voitu lisätä: ','Could not add pose: ')+e.message);}
}
function poseBody(angle,jointId){
 const body=window.AstralPupuBody03?.build?.();
 if(!body)throw Error('PUPU-03 is not loaded');
 const spec=JOINTS.find(j=>j.id===jointId);if(!spec)throw Error('Unknown joint');
 const deg=clamp(Number(angle)||0,spec.min,spec.max),a=rad(deg);
 const boneIds=descendants(body.bones,spec.roots);
 const pivot=spec.pivot,axis=spec.axis;
 const transform=p=>rotate(p,pivot,axis,a).map(v=>+v.toFixed(5));
 const surfaceParts=body.surfaceParts.map(part=>boneIds.has(part.pupuSkinBone)
  ?{...part,points:part.points.map(transform)}:part);
 return {...body,surfaceParts,jointId,angle:deg,
  validation:{finite:surfaceParts.every(p=>p.points.every(q=>q.length===3&&q.every(Number.isFinite))),
   edges:surfaceParts.every(p=>p.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<p.points.length))),
   movedParts:surfaceParts.filter((p,i)=>boneIds.has(body.surfaceParts[i].pupuSkinBone)).length}};
}
function poseBodyWeighted(angle,jointId,blendRadius=.18){
 const body=window.AstralPupuBody03?.build?.();if(!body)throw Error('PUPU-03 is not loaded');
 const spec=JOINTS.find(j=>j.id===jointId);if(!spec)throw Error('Unknown joint');
 const deg=clamp(Number(angle)||0,spec.min,spec.max),radius=clamp(Number(blendRadius)||.18,.06,.35);
 const byId=new Map(body.bones.map(b=>[b.id,b]));
 const childIds=descendants(body.bones,spec.roots);
 const parentIds=new Set(spec.roots.map(id=>byId.get(id)?.parent).filter(Boolean));
 const smooth=t=>{const x=clamp(t,0,1);return x*x*(3-2*x);};
 const distance=p=>Math.hypot(p[0]-spec.pivot[0],p[1]-spec.pivot[1],p[2]-spec.pivot[2]);
 const transform=(p,w)=>rotate(p,spec.pivot,spec.axis,rad(deg*w)).map(v=>+v.toFixed(5));
 const surfaceParts=body.surfaceParts.map(part=>{
  const child=childIds.has(part.pupuSkinBone),parent=parentIds.has(part.pupuSkinBone);
  if(!child&&!parent)return {...part,points:part.points.map(p=>p.slice())};
  return {...part,points:part.points.map(p=>{
   const t=smooth(distance(p)/radius),weight=child?t:1-t;
   return weight<.0005?p.slice():transform(p,weight);
  })};
 });
 return {...body,surfaceParts,jointId,angle:deg,blendRadius:radius,
  validation:{finite:surfaceParts.every(p=>p.points.every(q=>q.length===3&&q.every(Number.isFinite))),
   edges:surfaceParts.every(p=>p.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<p.points.length))),
   childParts:surfaceParts.filter(p=>childIds.has(p.pupuSkinBone)).length,
   parentParts:surfaceParts.filter(p=>parentIds.has(p.pupuSkinBone)).length,
   blendedVertices:surfaceParts.reduce((n,p,i)=>n+p.points.filter((q,j)=>JSON.stringify(q)!==JSON.stringify(body.surfaceParts[i].points[j])).length,0),
   radiusValid:radius>=.06&&radius<=.35}};
}
function install(){
 if(document.getElementById('pupu-rig02-card'))return true;
 panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-rig02-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #8bb9c9;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('PUPU-02 · Nivelten asentotesti','PUPU-02 · Joint pose test');
 const desc=document.createElement('p');desc.textContent=tr('Valitse nivel ja kokeile kiertoa. Tämä luo erillisen 3D-asentonäytteen eikä muuta alkuperäistä luurankoa.','Select a joint and test its rotation. This creates a separate 3D pose preview and does not change the original skeleton.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 select=document.createElement('select');select.id='pupu-rig02-joint';select.style.cssText='width:100%;min-height:40px;margin:4px 0;background:#203d50;color:#fff;border:1px solid #8bb9c9;border-radius:7px;padding:6px';
 for(const j of JOINTS){const o=document.createElement('option');o.value=j.id;o.textContent=tr(j.label[0],j.label[1]);select.append(o);}
 const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0';
 slider=document.createElement('input');slider.type='range';slider.id='pupu-rig02-angle';slider.min='-110';slider.max='110';slider.step='1';slider.value='0';slider.style.cssText='flex:1;min-width:0';
 value=document.createElement('output');value.style.cssText='min-width:48px;text-align:right;font-variant-numeric:tabular-nums';row.append(slider,value);
 insertButton=document.createElement('button');insertButton.type='button';insertButton.textContent=tr('Lisää nivelasennon 3D-näyte','Add 3D joint-pose preview');
 insertButton.style.cssText='width:100%;min-height:42px;border:1px solid #8bb9c9;border-radius:8px;background:#294e60;color:#fff2d6;padding:7px;font:650 13px system-ui';
 notice=document.createElement('p');notice.setAttribute('role','status');notice.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 select.addEventListener('change',()=>{const j=JOINTS.find(x=>x.id===select.value);slider.min=String(j.min);slider.max=String(j.max);slider.value='0';render();});
 slider.addEventListener('input',render);insertButton.addEventListener('click',addPose);
 card.append(title,desc,select,row,insertButton,notice);panel.append(card);render();return true;
}
let tries=0;const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuRig02=Object.freeze({version:'PUPU-02',joints:()=>JOINTS.map(j=>({...j})),pose,poseBody,poseBodyWeighted,
 validate:()=>{const results=JOINTS.map(j=>{const p=pose((j.min+j.max)/2,j.id);return{id:j.id,ok:p.validation.finite&&p.validation.edges,movedBones:p.validation.movedBones};});return{ok:results.every(x=>x.ok&&x.movedBones>0),tests:results.length,results};}});
})();