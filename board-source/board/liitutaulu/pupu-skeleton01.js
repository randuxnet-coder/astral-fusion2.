/* Astral PUPU-01 — new rabbit skeleton, built as editable XYZ geometry.
 * No 2D tracing, no reuse of the old rabbit mesh, and no AI integration changes.
 * Y is up, +Z is forward. PUPU-02 will add live joint posing to this bone map.
 */
(()=>{'use strict';
if(window.AstralPupuSkeleton01)return;
const FI=document.documentElement.lang!=='en';
const tr=(fi,en)=>FI?fi:en;
const V=(x,y,z)=>[+x.toFixed(5),+y.toFixed(5),+z.toFixed(5)];
const add=(a,b)=>a.map((n,i)=>n+b[i]);
const mid=(a,b)=>a.map((n,i)=>(n+b[i])*.5);
const bones=[];
const joints=[];
const strokes=[];
function joint(id,name,p,r=.026,group='axial'){
 joints.push({id,name,position:p.slice(),radius:r,group});
 const points=[],edges=[];
 const axes=[
  [[1,0,0],[0,1,0]],[[1,0,0],[0,0,1]],[[0,1,0],[0,0,1]]
 ];
 axes.forEach(([u,v])=>{
  const N=10,offset=points.length;
  for(let i=0;i<N;i++){
   const a=2*Math.PI*i/N;
   points.push(V(p[0]+r*(u[0]*Math.cos(a)+v[0]*Math.sin(a)),
    p[1]+r*(u[1]*Math.cos(a)+v[1]*Math.sin(a)),
    p[2]+r*(u[2]*Math.cos(a)+v[2]*Math.sin(a))));
   edges.push([offset+i,offset+(i+1)%N]);
  }
 });
 strokes.push({plane:1,shape:'line',name:'Nivel · '+name,
  color:group==='ear'?'#d99cae':group==='limb'?'#83c8d3':'#f0d39a',
  width:.006,points,edges,pupuRig01:1,pupuJointId:id,pupuPart:'joint',
  metadata:{role:'pupu-skeleton-joint',editableXYZ:true,anatomical:true}});
}
function bone(id,name,parent,a,b,group='axial',thickness=.009){
 const points=[a.slice(),mid(a,b),b.slice()];
 const item={id,name,parent,start:a.slice(),end:b.slice(),group,thickness};
 bones.push(item);
 strokes.push({plane:1,shape:'line',name:'Luu · '+name,
  color:group==='ear'?'#e4a9b7':group==='limb'?'#a6d8df':group==='tail'?'#e9bd78':'#e9d8b7',
  width:thickness,points,edges:[[0,1],[1,2]],pupuRig01:1,pupuBoneId:id,
  pupuParent:parent,pupuGroup:group,
  metadata:{role:'pupu-skeleton-bone',editableXYZ:true,anatomical:true,
   boneId:id,parentBone:parent,axis:'XYZ'}});
}
function curve(name,points,group='axial',closed=false){
 const clean=points.map(p=>p.slice()),edges=clean.slice(1).map((_,i)=>[i,i+1]);
 if(closed&&clean.length>2)edges.push([clean.length-1,0]);
 strokes.push({plane:1,shape:'line',name,color:group==='rib'?'#c9b9a2':'#d8c8ad',
  width:.006,points:clean,edges,pupuRig01:1,pupuPart:group,
  metadata:{role:'pupu-skeletal-arc',editableXYZ:true,anatomical:true}});
}
function build(){
 bones.length=0;joints.length=0;strokes.length=0;
 const P={
  sacrum:V(0,.57,-.48),pelvis:V(0,.59,-.40),lumbar:V(0,.63,-.23),
  midspine:V(0,.66,0),thorax:V(0,.65,.25),sternum:V(0,.43,.28),
  neck:V(0,.72,.54),skull:V(0,.79,.77),nose:V(0,.72,1.02),
  jaw:V(0,.64,.85),tail:V(0,.60,-.65),tailTip:V(0,.67,-.82)
 };
 joint('pelvis','Lantio',P.pelvis,.042);
 joint('lumbar','Lanneranka',P.lumbar,.027);
 joint('thorax','Rintaranka',P.thorax,.034);
 joint('neck','Niska',P.neck,.028);
 joint('skull','Kallo',P.skull,.042);
 joint('jaw','Leukanivel',P.jaw,.018);
 bone('sacrum','ristiluu',null,P.sacrum,P.pelvis);
 bone('lumbar-spine','lanneranka','sacrum',P.pelvis,P.lumbar);
 bone('thoracic-spine','rintaranka','lumbar-spine',P.lumbar,P.thorax);
 bone('cervical-spine','kaularanka','thoracic-spine',P.thorax,P.neck);
 bone('skull-base','kallonpohja','cervical-spine',P.neck,P.skull);
 bone('mandible','alaleuka','skull-base',P.jaw,P.nose,'head',.007);
 bone('tail-base','hannan tyvi','sacrum',P.sacrum,P.tail,'tail',.008);
 bone('tail-tip','hannan karki','tail-base',P.tail,P.tailTip,'tail',.006);
 // Skull outline and jaw hinge: all curves are true XYZ paths.
 curve('Kallon otsakaari',[V(-.12,.80,.77),V(-.09,.91,.79),V(0,.95,.81),V(.09,.91,.79),V(.12,.80,.77)],'head');
 curve('Kuonon luukaari',[V(-.10,.77,.86),V(-.07,.72,.98),P.nose,V(.07,.72,.98),V(.10,.77,.86)],'head');
 curve('Alaleuan kaari',[V(-.085,.66,.77),V(-.07,.61,.86),V(0,.60,.91),V(.07,.61,.86),V(.085,.66,.77)],'head');
 // Five paired ribs with sternum attachments.
 for(let i=0;i<5;i++){
  const z=.31-i*.105, y=.64-i*.018, rx=.20-i*.012, ry=.15-i*.009;
  for(const side of [-1,1]){
   const pts=[];
   for(let k=0;k<=8;k++){
    const t=k/8*Math.PI*.92;
    pts.push(V(side*rx*Math.sin(t),y-ry*Math.cos(t),z-.025*Math.sin(t)));
   }
   curve('Kylkiluu '+(i+1)+' · '+(side<0?'vasen':'oikea'),pts,'rib');
  }
 }
 bone('sternum','rintalasta','thoracic-spine',V(0,.62,.31),P.sternum,'axial',.008);
 // Shoulder girdle and front limbs.
 for(const s of [-1,1]){
  const side=s<0?'L':'R',word=s<0?'vasen':'oikea';
  const shoulder=V(s*.205,.62,.38),elbow=V(s*.255,.39,.43),
   wrist=V(s*.27,.16,.48),palm=V(s*.27,.105,.60);
  joint('shoulder-'+side,word+' lapaluu',shoulder,.028,'limb');
  joint('elbow-'+side,word+' kyynarpaa',elbow,.023,'limb');
  joint('wrist-'+side,word+' ranne',wrist,.018,'limb');
  bone('scapula-'+side,word+' lapaluu','thoracic-spine',V(s*.12,.69,.27),shoulder,'limb',.008);
  bone('humerus-'+side,word+' olkaluu','scapula-'+side,shoulder,elbow,'limb',.010);
  bone('radius-ulna-'+side,word+' kyynarvarsi','humerus-'+side,elbow,wrist,'limb',.008);
  bone('metacarpal-'+side,word+' kämmenluut','radius-ulna-'+side,wrist,palm,'limb',.007);
  for(let toe=0;toe<3;toe++){
   const x=s*(.27+(toe-1)*.043),start=V(s*.27,.105,.60),end=V(x,.075,.70+(toe===1?.035:0));
   bone('front-toe-'+side+'-'+toe,word+' etutassun varvas '+(toe+1),'metacarpal-'+side,start,end,'limb',.005);
  }
 }
 // Pelvic girdle and powerful hind limbs, including hock and long metatarsals.
 for(const s of [-1,1]){
  const side=s<0?'L':'R',word=s<0?'vasen':'oikea';
  const hip=V(s*.17,.55,-.43),knee=V(s*.275,.31,-.27),
   hock=V(s*.275,.14,-.58),ankle=V(s*.275,.10,-.43),foot=V(s*.275,.085,-.20);
  joint('hip-'+side,word+' lonkkanivel',hip,.031,'limb');
  joint('knee-'+side,word+' polvi',knee,.024,'limb');
  joint('hock-'+side,word+' kinner',hock,.022,'limb');
  joint('ankle-'+side,word+' nilkka',ankle,.018,'limb');
  bone('femur-'+side,word+' reisiluu','sacrum',hip,knee,'limb',.012);
  bone('tibia-fibula-'+side,word+' saari','femur-'+side,knee,hock,'limb',.009);
  bone('calcaneus-'+side,word+' kinnerluu','tibia-fibula-'+side,hock,ankle,'limb',.008);
  bone('metatarsal-hind-'+side,word+' takajalan jalkapöytä','calcaneus-'+side,ankle,foot,'limb',.008);
  for(let toe=0;toe<4;toe++){
   const x=s*(.275+(toe-1.5)*.032),start=foot,end=V(x,.07,-.10+(toe===1||toe===2?.045:0));
   bone('hind-toe-'+side+'-'+toe,word+' takatassun varvas '+(toe+1),'metatarsal-hind-'+side,start,end,'limb',.005);
  }
 }
 // Two independently articulated ears, each with three bone sections.
 for(const s of [-1,1]){
  const side=s<0?'L':'R',word=s<0?'vasen':'oikea';
  const base=V(s*.085,.96,.77),midEar=V(s*.12,1.22,.78),tip=V(s*.16,1.52,.79);
  const midJoint=V(s*.12,1.22,.78);
  joint('ear-root-'+side,word+' korven tyvi',base,.018,'ear');
  joint('ear-mid-'+side,word+' korven keskiosa',midJoint,.014,'ear');
  bone('ear-base-'+side,word+' korven tyviosa','skull-base',base,midEar,'ear',.007);
  bone('ear-tip-'+side,word+' korven karki','ear-base-'+side,midEar,tip,'ear',.006);
  curve(word+' korvan rustokaari',[base,V(s*.10,1.08,.785),V(s*.12,1.22,.78),V(s*.14,1.38,.785),tip],'ear');
 }
 // Joint markers for the tail and spine endpoints.
 joint('tail-root','hannan nivel',P.tail,.016,'tail');
 joint('tail-end','hannan karki',P.tailTip,.013,'tail');
 return {bones:bones.map(x=>({...x,start:x.start.slice(),end:x.end.slice()})),
  joints:joints.map(x=>({...x,position:x.position.slice()})),strokes:strokes.map(x=>({...x,
   points:x.points.map(p=>p.slice()),edges:x.edges.map(e=>e.slice())}))};
}
function insert(){
 const bridge=window.AstralAnimationBridge;
 if(!window.AstralBoard3D?.getStatus?.().active)return{ok:false,reason:'open-3d-first'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return{ok:false,reason:'native-3d-unavailable'};
 const model=build();
 if(model.strokes.length>100||model.strokes.some(s=>!s.points.every(p=>p.length===3&&p.every(Number.isFinite))))
  return{ok:false,reason:'geometry-validation'};
 const result=bridge.insertCharacter(model.strokes,tr('Uusi pupu · PUPU-01 luuranko','New rabbit · PUPU-01 skeleton'));
 if(!result?.id)return{ok:false,reason:'insert-failed'};
 bridge.selectActor?.(result.id);
 window.dispatchEvent(new CustomEvent('astral:pupu-skeleton-added',{detail:{actorId:result.id,
  boneCount:model.bones.length,jointCount:model.joints.length,strokeCount:model.strokes.length}}));
 return{ok:true,actorId:result.id,boneCount:model.bones.length,jointCount:model.joints.length,
  strokeCount:model.strokes.length,model};
}
function install(){
 if(document.getElementById('pupu-skeleton01-card'))return true;
 const panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-skeleton01-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #d5b27b;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('🐇 Uusi pupu · anatominen luuranko','🐇 New rabbit · anatomical skeleton');
 const desc=document.createElement('p');desc.textContent=tr('PUPU-01: 3D-XYZ-luuranko, selkäranka, kylkiluut, kallo, korvien tukirangat, etu- ja takaraajat, kintereet ja varpaat. Vanha pupu säilyy koskemattomana.','PUPU-01: 3D XYZ skeleton with spine, ribs, skull, ear supports, fore/hind limbs, hocks and toes. The previous rabbit remains untouched.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 const button=document.createElement('button');button.type='button';button.textContent=tr('Lisää uusi pupun luuranko 3D-työpöydälle','Add new rabbit skeleton to 3D workspace');
 button.style.cssText='min-height:43px;width:100%;border:1px solid #d6bd91;border-radius:8px;background:#2c4b60;color:#fff2d6;padding:7px;font:650 13px system-ui';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 button.addEventListener('click',()=>{
  const result=insert();
  status.textContent=result.ok
   ?tr('PUPU-01 lisätty: ','PUPU-01 added: ')+result.boneCount+' '+tr('luuta, ','bones, ')+result.jointCount+' '+tr('nivelkohtaa. Seuraava vaihe: nivelten ohjaus.','joint markers. Next: joint controls.')
   :tr('Luurankoa ei lisätty: ','Skeleton not added: ')+result.reason;
 });
 card.append(title,desc,button,status);panel.append(card);return true;
}
let tries=0;
const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuSkeleton01=Object.freeze({version:'PUPU-01',build,insert,
 status:()=>({version:'PUPU-01',boneCount:bones.length,jointCount:joints.length,strokeCount:strokes.length}),
 validate:()=>{const m=build();return{ok:m.bones.length>=30&&m.joints.length>=20&&m.strokes.length<100&&
  m.strokes.every(s=>s.points.every(p=>p.length===3&&p.every(Number.isFinite))&&s.edges.every(e=>e[0]<s.points.length&&e[1]<s.points.length)),
  boneCount:m.bones.length,jointCount:m.joints.length,strokeCount:m.strokes.length};}
});
})();