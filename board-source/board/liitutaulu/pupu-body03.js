/* Astral PUPU-03 — volumetric rabbit body parts around the PUPU-01 rig.
 * Geometry is true XYZ ellipsoid/surface data. Material and bone tags are render metadata;
 * deformable skin binding is intentionally reserved for PUPU-04/05.
 */
(()=>{'use strict';
if(window.AstralPupuBody03)return;
const FI=document.documentElement.lang!=='en',tr=(fi,en)=>FI?fi:en;
const V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k),mid=(a,b)=>mul(add(a,b),.5);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=a=>Math.hypot(...a)||1,unit=a=>mul(a,1/length(a));
const round=p=>p.map(v=>+v.toFixed(5));
const COLORS=Object.freeze({
 fur:'#e9e4d7',furLight:'#f7f2e8',belly:'#d6e5e3',innerEar:'#d99cac',
 nose:'#d9859a',eye:'#243449',whisker:'#c9d4d2',paw:'#dfc9c4',claw:'#eee6da'
});
const PARTS=[];
function surface(name,center,radii,color,bone,material='fur',basis=null){
 const [rx,ry,rz]=radii,axis=basis||[[1,0,0],[0,1,0],[0,0,1]];
 const [u,v,w]=axis,points=[],edges=[],N=16;
 const addRing=(a,b)=>{
  const start=points.length;
  for(let i=0;i<N;i++){const t=2*Math.PI*i/N,c=Math.cos(t),s=Math.sin(t);
   points.push(round(add(center,add(mul(a,c),mul(b,s),1))));}
  for(let i=0;i<N;i++)edges.push([start+i,start+(i+1)%N]);
 };
 addRing(mul(u,rx),mul(v,ry));
 addRing(mul(u,rx),mul(w,rz));
 addRing(mul(v,ry),mul(w,rz));
 const part={plane:1,shape:'sphere',name,color,width:.003,points,edges,
  pupuBody03:1,pupuSkinBone:bone,pupuMaterial:material,
  pupuTextureFrame:{center:center.slice(),radii:radii.slice(),basis:axis.map(v=>v.slice())},
  metadata:{role:'pupu-volumetric-body-part',editableXYZ:true,skinBone:bone,material,anatomical:true}};
 if(window.AstralSkin?.fit){const skin=window.AstralSkin.fit(part,'solid');if(skin)part.skin=skin;}
 PARTS.push(part);return part;
}
function ball(name,c,r,color,bone,material='fur'){
 return surface(name,c,r,color,bone,material);
}
function segment(name,a,b,radius,depth,color,bone,material='fur'){
 const axis=unit(sub(b,a)),reference=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],
  u=unit(cross(axis,reference)),v=unit(cross(axis,u));
 return surface(name,mid(a,b),[radius,depth,length(sub(b,a))*.58],color,bone,material,[u,v,axis]);
}
function build(){
 PARTS.length=0;
 // Main torso, chest, abdomen and pelvis volumes.
 ball('Vartalon turkki',V(0,.63,-.04),[.205,.205,.44],COLORS.fur,'thoracic-spine');
 ball('Rintakehä',V(0,.66,.25),[.195,.19,.205],COLORS.furLight,'thoracic-spine');
 ball('Vatsan pehmeä pinta',V(0,.49,.06),[.165,.115,.30],COLORS.belly,'thoracic-spine','belly');
 ball('Lantion runko',V(0,.59,-.40),[.205,.18,.20],COLORS.fur,'sacrum');
 for(const s of [-1,1]){
  const side=s<0?'Vasen':'Oikea',word=s<0?'L':'R';
  ball(side+' pakaralihas',V(s*.145,.49,-.40),[.155,.17,.22],COLORS.fur,'femur-'+word);
  ball(side+' lapaseutu',V(s*.145,.64,.34),[.11,.135,.15],COLORS.fur,'scapula-'+word);
  segment(side+' olkavarren pinta',V(s*.205,.62,.38),V(s*.255,.39,.43),.075,.075,COLORS.fur,'humerus-'+word);
  segment(side+' kyynarvarren pinta',V(s*.255,.39,.43),V(s*.27,.16,.48),.052,.055,COLORS.fur,'radius-ulna-'+word);
  ball(side+' etutassu',V(s*.27,.105,.62),[.075,.055,.12],COLORS.paw,'metacarpal-'+word,'paw');
  segment(side+' reiden pinta',V(s*.17,.55,-.43),V(s*.275,.31,-.27),.105,.105,COLORS.fur,'femur-'+word);
  segment(side+' saaren pinta',V(s*.275,.31,-.27),V(s*.275,.14,-.58),.065,.07,COLORS.fur,'tibia-fibula-'+word);
  ball(side+' takatassu',V(s*.275,.085,-.15),[.115,.065,.18],COLORS.paw,'metatarsal-hind-'+word,'paw');
  for(let i=0;i<3;i++)ball(side+' etutassun varvas '+(i+1),V(s*(.27+(i-1)*.043),.075,.70+(i===1?.035:0)),[.022,.025,.065],COLORS.furLight,'front-toe-'+word+'-'+i);
  for(let i=0;i<4;i++)ball(side+' takatassun varvas '+(i+1),V(s*(.275+(i-1.5)*.032),.07,-.075+(i===1||i===2?.045:0)),[.022,.022,.07],COLORS.furLight,'hind-toe-'+word+'-'+i);
 }
 // Neck, head and muzzle volumes.
 segment('Niskan turkki',V(0,.72,.48),V(0,.79,.69),.115,.12,COLORS.fur,'cervical-spine');
 ball('Kallon pinta',V(0,.82,.77),[.155,.165,.19],COLORS.furLight,'skull-base');
 ball('Kuono',V(0,.73,.92),[.105,.075,.105],COLORS.fur,'mandible');
 ball('Leuan pehmea pinta',V(0,.655,.87),[.085,.045,.095],COLORS.belly,'mandible','belly');
 for(const s of [-1,1]){
  const side=s<0?'Vasen':'Oikea',word=s<0?'L':'R';
  ball(side+' poski',V(s*.082,.75,.88),[.075,.065,.075],COLORS.furLight,'skull-base');
  ball(side+' silma',V(s*.082,.845,.925),[.025,.035,.018],COLORS.eye,'skull-base','eye');
  // Ear shells and inner ear surfaces are separate editable XYZ objects.
  segment(side+' korvan ulkopinta',V(s*.085,.97,.77),V(s*.16,1.48,.79),.062,.035,COLORS.furLight,'ear-base-'+word);
  segment(side+' korvan sisapinta',V(s*.095,1.00,.804),V(s*.155,1.43,.814),.031,.012,COLORS.innerEar,'ear-base-'+word,'inner-ear');
  for(let i=0;i<3;i++){
   const y=.72+(i-1)*.025;
   const pts=[V(s*.15,y,.96),V(s*.24,y+(1-i)*.025,.98),V(s*(.34+i*.02),y+(1-i)*.04,.99)];
   const edges=[[0,1],[1,2]];
   PARTS.push({plane:1,shape:'line',name:side+' viiksi '+(i+1),color:COLORS.whisker,width:.0025,
    points:pts.map(round),edges,pupuBody03:1,pupuSkinBone:'skull-base',pupuMaterial:'whisker',
    metadata:{role:'pupu-whisker',editableXYZ:true,skinBone:'skull-base',material:'whisker'}});
  }
 }
 ball('Nena',V(0,.755,1.015),[.034,.026,.025],COLORS.nose,'mandible','nose');
 ball('Hannan tyven pehmea pinta',V(0,.60,-.59),[.105,.095,.14],COLORS.fur,'tail-base');
 ball('Hanta',V(0,.61,-.69),[.095,.095,.105],COLORS.furLight,'tail-tip');
 // Small claws on all four paws, separate from fur geometry.
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(.27+(i-1)*.043);
  ball((s<0?'Vasen':'Oikea')+' etukynsi '+(i+1),V(x,.073,.755),[.009,.008,.025],COLORS.claw,'front-toe-'+(s<0?'L':'R')+'-'+i,'claw');
 }
 const skeleton=window.AstralPupuSkeleton01?.build?.();
 if(!skeleton)throw Error('PUPU-01 is not loaded');
 const strokes=[...skeleton.strokes,...PARTS.map(p=>({...p,
  points:p.points.map(q=>q.slice()),edges:p.edges.map(e=>e.slice())}))];
 return {bones:skeleton.bones,joints:skeleton.joints,strokes,surfaceParts:PARTS.map(p=>({...p,points:p.points.map(q=>q.slice()),edges:p.edges.map(e=>e.slice())})),bodyParts:PARTS.length,
  validation:{finite:strokes.every(s=>s.points.every(p=>p.length===3&&p.every(Number.isFinite))),
   edges:strokes.every(s=>s.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<s.points.length))),
   skinTagged:PARTS.every(p=>typeof p.pupuSkinBone==='string'&&p.pupuSkinBone.length>0),
   surfaced:PARTS.filter(p=>p.shape==='sphere'&&p.skin?.faces?.length).length}};
}
function insert(){
 const bridge=window.AstralAnimationBridge;
 if(!window.AstralBoard3D?.getStatus?.().active)return{ok:false,reason:'open-3d-first'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return{ok:false,reason:'native-3d-unavailable'};
 const model=build();
 if(!model.validation.finite||!model.validation.edges||!model.validation.skinTagged)
  return{ok:false,reason:'geometry-validation'};
 const result=bridge.insertCharacter(model.surfaceParts,tr('Pupun vartalopinnat · PUPU-03','Rabbit body surfaces · PUPU-03'));
 if(!result?.id)return{ok:false,reason:'insert-failed'};
 bridge.selectActor?.(result.id);
 window.dispatchEvent(new CustomEvent('astral:pupu-body-added',{detail:{actorId:result.id,
  bodyParts:model.bodyParts,boneCount:model.bones.length,jointCount:model.joints.length,
  strokeCount:model.strokes.length}}));
 return{ok:true,actorId:result.id,bodyParts:model.bodyParts,boneCount:model.bones.length,
  jointCount:model.joints.length,strokeCount:model.strokes.length,validation:model.validation};
}
function install(){
 if(document.getElementById('pupu-body03-card'))return true;
 const panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-body03-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #b5a2cc;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('PUPU-03 · 3D-vartalomalli','PUPU-03 · 3D body model');
 const desc=document.createElement('p');desc.textContent=tr('PUPU-01-luurangon päälle lisättävä pintakerros: erilliset XYZ-tilavuusosat ja luukiinnitysmerkinnät. Lisää ensin luuranko, jotta osat asettuvat samaan näkymään.','Surface layer for the PUPU-01 skeleton: separate XYZ volumes with bone-binding tags. Add the skeleton first so both appear in the same scene.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 const button=document.createElement('button');button.type='button';button.textContent=tr('Lisää pupun vartalopinnat 3D-työpöydälle','Add rabbit body surfaces to 3D workspace');
 button.style.cssText='width:100%;min-height:42px;border:1px solid #b5a2cc;border-radius:8px;background:#3c3858;color:#fff2d6;padding:7px;font:650 13px system-ui';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 button.addEventListener('click',()=>{const r=insert();status.textContent=r.ok?
  tr('Uusi pupu lisätty: ','New rabbit added: ')+r.bodyParts+' '+tr('pintaosaa ja ','surface parts and ')+r.boneCount+' '+tr('luuta.','bones.'):
  tr('Pupua ei lisätty: ','Rabbit not added: ')+r.reason;});
 card.append(title,desc,button,status);panel.append(card);return true;
}
let tries=0;const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuBody03=Object.freeze({version:'PUPU-03',build,insert,
 validate:()=>{const m=build();return{ok:m.validation.finite&&m.validation.edges&&m.validation.skinTagged&&m.bodyParts>=30,
  boneCount:m.bones.length,jointCount:m.joints.length,bodyParts:m.bodyParts,
  strokeCount:m.strokes.length,surfaced:m.validation.surfaced,validation:m.validation};}});
})();