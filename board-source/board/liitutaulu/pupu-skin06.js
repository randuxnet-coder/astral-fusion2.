/* Astral PUPU-06 — smooth weighted skin transition around articulated joints.
 * The deformation is a deterministic XYZ blend between the selected child chain
 * and its parent surface. It does not claim GPU skinning or UV texture support.
 */
(()=>{'use strict';
if(window.AstralPupuSkin06)return;
const FI=document.documentElement.lang!=='en',tr=(fi,en)=>FI?fi:en;
function build(jointId,angle,blendRadius=.18){
 const rig=window.AstralPupuRig02,bodyBuilder=window.AstralPupuBody03,furBuilder=window.AstralPupuMaterials04;
 if(!rig?.poseBodyWeighted||!bodyBuilder||!furBuilder)throw Error('PUPU-01–05 must be loaded');
 const spec=rig.joints().find(j=>j.id===jointId);if(!spec)throw Error('Unknown joint');
 const skeleton=rig.pose(angle,jointId),body=rig.poseBodyWeighted(angle,jointId,blendRadius);
 const fur=furBuilder.build({body}),bodyActor=[...body.surfaceParts,...fur.groups];
 return {jointId,angle:body.angle,blendRadius:body.blendRadius,skeleton,body,fur,bodyActor,
  validation:{skeletonFinite:skeleton.validation.finite&&skeleton.validation.edges,
   bodyFinite:body.validation.finite&&body.validation.edges,
   parentBlend:body.validation.parentParts>0,childSkin:body.validation.childParts>0,
   blendedVertices:body.validation.blendedVertices>0,radiusValid:body.validation.radiusValid,
   furFinite:fur.validation.finite&&fur.validation.edges&&fur.validation.bounded,
   bodyPartLimit:bodyActor.length<100}};
}
function insert(jointId,angle,blendRadius){
 const bridge=window.AstralAnimationBridge;
 if(!window.AstralBoard3D?.getStatus?.().active)return{ok:false,reason:'open-3d-first'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return{ok:false,reason:'native-3d-unavailable'};
 let model;try{model=build(jointId,angle,blendRadius)}catch(e){return{ok:false,reason:e.message}}
 if(!Object.values(model.validation).every(Boolean))return{ok:false,reason:'weighted-skin-validation'};
 const rigActor=bridge.insertCharacter(model.skeleton.strokes,
  tr('Pupu · luuranko · ','Rabbit · skeleton · ')+jointId+' '+model.angle+'°');
 if(!rigActor?.id)return{ok:false,reason:'skeleton-insert-failed'};
 const surfaceActor=bridge.insertCharacter(model.bodyActor,
  tr('Pupu · pehmeä ihosidonta · ','Rabbit · smooth skin · ')+jointId+' '+model.angle+'°');
 if(!surfaceActor?.id)return{ok:false,partial:true,rigActorId:rigActor.id,reason:'surface-insert-failed'};
 bridge.selectActor?.(surfaceActor.id);
 window.dispatchEvent(new CustomEvent('astral:pupu-soft-skin-added',{detail:{
  rigActorId:rigActor.id,surfaceActorId:surfaceActor.id,jointId,angle:model.angle,
  blendRadius:model.blendRadius,blendedVertices:model.body.validation.blendedVertices,
  furStrands:model.fur.strands}}));
 return{ok:true,rigActorId:rigActor.id,surfaceActorId:surfaceActor.id,jointId,
  angle:model.angle,blendRadius:model.blendRadius,blendedVertices:model.body.validation.blendedVertices,
  furStrands:model.fur.strands,validation:model.validation};
}
function install(){
 if(document.getElementById('pupu-skin06-card'))return true;
 const panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-skin06-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #8fc5b2;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('PUPU-06 · Pehmeä nivelten ihosidonta','PUPU-06 · Smooth joint skin');
 const desc=document.createElement('p');desc.textContent=tr('Pinnan vaikutus häivytetään lapsi- ja vanhempiluun välillä. Säädä nivelen kulmaa ja pehmeän siirtymän leveyttä.','Surface influence blends between child and parent bones. Adjust the joint angle and the width of the soft transition.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 const joints=window.AstralPupuRig02.joints();
 const select=document.createElement('select');select.id='pupu-skin06-joint';select.style.cssText='width:100%;min-height:40px;margin:4px 0;background:#203d50;color:#fff;border:1px solid #8fc5b2;border-radius:7px;padding:6px';
 for(const j of joints){const o=document.createElement('option');o.value=j.id;o.textContent=tr(j.label[0],j.label[1]);select.append(o);}
 const makeRow=(id,label,min,max,value,step)=>{
  const wrap=document.createElement('label');wrap.style.cssText='display:flex;align-items:center;gap:8px;margin:7px 0;font-size:12px';
  const text=document.createElement('span');text.textContent=label;text.style.cssText='min-width:92px';
  const input=document.createElement('input');input.type='range';input.id=id;input.min=min;input.max=max;input.step=step;input.value=value;input.style.cssText='flex:1;min-width:0';
  const out=document.createElement('output');out.style.cssText='min-width:48px;text-align:right;font-variant-numeric:tabular-nums';
  wrap.append(text,input,out);return{wrap,input,out};
 };
 const angle=makeRow('pupu-skin06-angle','Kulma','-110','110','0','1');
 const radius=makeRow('pupu-skin06-radius',tr('Pehmeys','Blend'),'.06','.35','.18','.01');
 const sync=()=>{const j=joints.find(x=>x.id===select.value)||joints[0];angle.input.min=String(j.min);angle.input.max=String(j.max);angle.input.value='0';angle.out.textContent='0°';radius.out.textContent=Number(radius.input.value).toFixed(2)+' m';};
 select.addEventListener('change',sync);
 angle.input.addEventListener('input',()=>angle.out.textContent=angle.input.value+'°');
 radius.input.addEventListener('input',()=>radius.out.textContent=Number(radius.input.value).toFixed(2)+' m');
 const button=document.createElement('button');button.type='button';button.textContent=tr('Lisää pehmeä nivelasentonäyte','Add smooth joint-pose preview');
 button.style.cssText='width:100%;min-height:42px;border:1px solid #8fc5b2;border-radius:8px;background:#285648;color:#fff2d6;padding:7px;font:650 13px system-ui';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 button.addEventListener('click',()=>{const r=insert(select.value,Number(angle.input.value),Number(radius.input.value));status.textContent=r.ok?
  tr('Pehmeä asentonäyte lisätty. Muuttuneet pintapisteet: ','Smooth pose preview added. Deformed surface points: ')+r.blendedVertices+'. '+tr('Turkkisäikeitä: ','Fur strands: ')+r.furStrands+'.':
  tr('Asentonäytteen lisäys epäonnistui: ','Could not add pose preview: ')+r.reason;});
 card.append(title,desc,select,angle.wrap,radius.wrap,button,status);panel.append(card);sync();return true;
}
let tries=0;const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuSkin06=Object.freeze({version:'PUPU-06',build,insert,
 validate:()=>{const joints=window.AstralPupuRig02?.joints?.()||[];
  const tests=joints.map(j=>{const midpoint=(j.min+j.max)/2,probeAngle=midpoint===0?(j.min/2):midpoint;const m=build(j.id,probeAngle,.18);return{id:j.id,
   ok:Object.values(m.validation).every(Boolean),blendedVertices:m.body.validation.blendedVertices,
   parentParts:m.body.validation.parentParts,childParts:m.body.validation.childParts,
   furStrands:m.fur.strands};});
  return{ok:tests.length===12&&tests.every(t=>t.ok),tests};}});
})();