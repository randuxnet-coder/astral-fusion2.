/* Astral PUPU-05 — rigid per-part surface binding preview.
 * Each surface part follows its tagged bone. This is a safe first skin-binding
 * pass; smooth multi-bone weights and live in-place deformation remain future work.
 */
(()=>{'use strict';
if(window.AstralPupuSkin05)return;
const FI=document.documentElement.lang!=='en',tr=(fi,en)=>FI?fi:en;
function build(jointId,angle){
 const rig=window.AstralPupuRig02,bodyBuilder=window.AstralPupuBody03,furBuilder=window.AstralPupuMaterials04;
 if(!rig||!bodyBuilder||!furBuilder)throw Error('PUPU-01–04 must be loaded');
 const spec=rig.joints().find(j=>j.id===jointId);if(!spec)throw Error('Unknown joint');
 const deg=Math.max(spec.min,Math.min(spec.max,Number(angle)||0));
 const skeleton=rig.pose(deg,jointId),body=rig.poseBody(deg,jointId),fur=furBuilder.build({body});
 const bodyActor=[...body.surfaceParts,...fur.groups];
 return {jointId,angle:deg,skeleton,body,fur,bodyActor,
  validation:{skeletonFinite:skeleton.validation.finite&&skeleton.validation.edges,
   bodyFinite:body.validation.finite&&body.validation.edges,
   furFinite:fur.validation.finite&&fur.validation.edges&&fur.validation.bounded,
   bodyPartLimit:bodyActor.length<100,rigidBindings:body.surfaceParts.every(p=>
    body.bones.some(b=>b.id===p.pupuSkinBone))}};
}
function insert(jointId,angle){
 const bridge=window.AstralAnimationBridge;
 if(!window.AstralBoard3D?.getStatus?.().active)return{ok:false,reason:'open-3d-first'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return{ok:false,reason:'native-3d-unavailable'};
 let model;try{model=build(jointId,angle)}catch(e){return{ok:false,reason:e.message}}
 if(!Object.values(model.validation).every(Boolean))return{ok:false,reason:'skin-validation'};
 // Separate rig and surface actors keep each import below Astral's 100-part character limit.
 const rigActor=bridge.insertCharacter(model.skeleton.strokes,
  tr('Pupu · luuranko · ','Rabbit · skeleton · ')+jointId+' '+model.angle+'°');
 if(!rigActor?.id)return{ok:false,reason:'skeleton-insert-failed'};
 const bodyActor=bridge.insertCharacter(model.bodyActor,
  tr('Pupu · sidotut pinnat · ','Rabbit · bound surfaces · ')+jointId+' '+model.angle+'°');
 if(!bodyActor?.id)return{ok:false,partial:true,rigActorId:rigActor.id,reason:'surface-insert-failed'};
 bridge.selectActor?.(bodyActor.id);
 window.dispatchEvent(new CustomEvent('astral:pupu-skin-added',{detail:{rigActorId:rigActor.id,
  bodyActorId:bodyActor.id,jointId,angle:model.angle,boneCount:model.skeleton.bones.length,
  surfaceParts:model.body.surfaceParts.length,furStrands:model.fur.strands}}));
 return{ok:true,rigActorId:rigActor.id,bodyActorId:bodyActor.id,jointId,
  angle:model.angle,boneCount:model.skeleton.bones.length,surfaceParts:model.body.surfaceParts.length,
  furStrands:model.fur.strands,validation:model.validation};
}
function install(){
 if(document.getElementById('pupu-skin05-card'))return true;
 const panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-skin05-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #8fc5b2;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('PUPU-05 · Luurangon ja pinnan sidonta','PUPU-05 · Skeleton and surface binding');
 const desc=document.createElement('p');desc.textContent=tr('Pintakappaleet seuraavat niille merkittyä luuta. Tämä on jäykkä osakohtainen sidonta, ei vielä pehmeä lihasdeformaatio.','Surface parts follow their assigned bones. This is rigid per-part binding, not yet smooth muscle deformation.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 const select=document.createElement('select');select.id='pupu-skin05-joint';select.style.cssText='width:100%;min-height:40px;margin:4px 0;background:#203d50;color:#fff;border:1px solid #8fc5b2;border-radius:7px;padding:6px';
 const joints=window.AstralPupuRig02.joints();
 for(const j of joints){const o=document.createElement('option');o.value=j.id;o.textContent=tr(j.label[0],j.label[1]);select.append(o);}
 const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0';
 const slider=document.createElement('input');slider.type='range';slider.id='pupu-skin05-angle';slider.style.cssText='flex:1;min-width:0';
 const value=document.createElement('output');value.style.cssText='min-width:48px;text-align:right;font-variant-numeric:tabular-nums';
 const sync=()=>{const j=joints.find(x=>x.id===select.value)||joints[0];slider.min=String(j.min);slider.max=String(j.max);slider.step='1';value.textContent=slider.value+'°';};
 select.addEventListener('change',()=>{slider.value='0';sync();});slider.addEventListener('input',()=>value.textContent=slider.value+'°');
 row.append(slider,value);
 const button=document.createElement('button');button.type='button';button.textContent=tr('Lisää koko pupun nivelasentonäyte','Add full rabbit joint-pose preview');
 button.style.cssText='width:100%;min-height:42px;border:1px solid #8fc5b2;border-radius:8px;background:#285648;color:#fff2d6;padding:7px;font:650 13px system-ui';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 button.addEventListener('click',()=>{const r=insert(select.value,Number(slider.value));status.textContent=r.ok?
  tr('Koko pupun asento lisätty. Pintakappaleita: ','Full rabbit pose added. Surface parts: ')+r.surfaceParts+'. '+tr('Luut: ','Bones: ')+r.boneCount+'.':
  tr('Asentonäytteen lisäys epäonnistui: ','Could not add pose preview: ')+r.reason;});
 card.append(title,desc,select,row,button,status);panel.append(card);sync();return true;
}
let tries=0;const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuSkin05=Object.freeze({version:'PUPU-05',build,insert,
 validate:()=>{const joints=window.AstralPupuRig02?.joints?.()||[];
  const tests=joints.map(j=>{const m=build(j.id,(j.min+j.max)/2);return{id:j.id,ok:Object.values(m.validation).every(Boolean),
   movedParts:m.body.validation.movedParts,furStrands:m.fur.strands};});
  return{ok:tests.length===12&&tests.every(t=>t.ok&&t.movedParts>0),tests};}});
})();