/* ASTRAL D14a — shared real XYZ architecture, no new scene or 2D stickers.
   Structural poles, rim and guy ropes do NOT cross true roof burn aperture.
   Shared houses gain two navigable interior zones via D14a scene-objects patch.
   Collision meshes are planning aids; engineering load and fire validation remain open. */
(()=>{'use strict';
if(window.AstralArchitectureD14A)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const TAU=Math.PI*2,MAX=2300;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const colors={pole:[.57,.49,.38],ring:[.72,.67,.54],rope:[.77,.74,.65],stake:[.34,.37,.42],path:[.49,.46,.36]};
const copy=p=>p.map(x=>x);
function triangular(a,b,c,col){return{v:[a,b,c],c:col}}
function bar(a,b,r,color,sides=5){
 if(!finite(a)||!finite(b)||!Number.isFinite(r)||r<=0)return[];
 const axis=b.map((x,i)=>x-a[i]),n=Math.hypot(...axis);if(n<.0001)return[];
 const d=axis.map(v=>v/n),ref=Math.abs(d[1])<.92?[0,1,0]:[1,0,0];
 const u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]];
 const mag=Math.hypot(...u)||1,v=u.map(x=>x/mag);
 const w=[d[1]*v[2]-d[2]*v[1],d[2]*v[0]-d[0]*v[2],d[0]*v[1]-d[1]*v[0]];
 const rings=[a,b].map(o=>Array.from({length:sides},(_,i)=>{
  const ang=TAU*i/sides;
  return o.map((x,k)=>x+r*(v[k]*Math.cos(ang)+w[k]*Math.sin(ang)));
 }));
 const faces=[];
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides;
  faces.push(triangular(rings[0][i],rings[1][i],rings[0][j],color));
  faces.push(triangular(rings[0][j],rings[1][i],rings[1][j],color));
 }
 return faces;
}
function strip(a,b,width,color,yOffset=.005){
 if(!finite(a)||!finite(b))return[];
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
 if(len<.005)return[];
 const ox=-dz/len*width/2,oz=dx/len*width/2;
 const A=[a[0]+ox,a[1]+yOffset,a[2]+oz],B=[a[0]-ox,a[1]+yOffset,a[2]-oz],
 C=[b[0]+ox,b[1]+yOffset,b[2]+oz],D=[b[0]-ox,b[1]+yOffset,b[2]-oz];
 return[triangular(A,B,C,color),triangular(B,D,C,color)];
}
const modelPoint=(t,r,angle,h)=>[t.center[0]+r*Math.cos(angle),t.center[1]+h,t.center[2]+r*Math.sin(angle)];
const roles=[],sockets=[];
let active=true,showRoofCut=false,current=null,parts=[],faces=[];
function generate(data,openRoof=false){
 const t=window.AstralTentD08c1?.cleanTent?.(data);
 if(!t)return{parts:[],faces:[],sockets:[],paths:[]};
 const p=[],out=[],anchors=[];
 const add=(id,role,a,b,r,col)=>{
  if(!finite(a)||!finite(b))return;
  const values=bar(a,b,r,col);
  if(!values.length)return;
  p.push({id,role,start:copy(a),end:copy(b),radius:r,
   magnets:[{role:'start',point:copy(a)},{role:'middle',point:a.map((v,i)=>(v+b[i])/2)},{role:'end',point:copy(b)}]});
  out.push(...values);
 };
 // Structural columns are around the circumference, not in the circus ring.
 const pillars=[0,2,7,9,11,14,17,19],root=t.radius*1.025;
 for(const k of pillars){
  const angle=TAU*k/20,a=modelPoint(t,root,angle,0),b=modelPoint(t,root,angle,t.eave+.028);
  add('tent:mast:'+k,'mast',a,b,.012,colors.pole);
  const stake=modelPoint(t,t.radius*1.43,angle,0);
  add('tent:rope:'+k,'rope',b,stake,.0045,colors.rope);
  add('tent:stake:'+k,'stake',stake,[stake[0],stake[1]-.045,stake[2]],.009,colors.stake);
 }
 // Ring struts follow the roof base; skip the existing side entrance (sector 4–6).
 for(let k=0;k<20;k++){
  if(k>=4&&k<=6)continue;
  const a=TAU*k/20,b=TAU*(k+1)/20;
  add('tent:rim:'+k,'rim',modelPoint(t,root,a,t.eave+.03),modelPoint(t,root,b,t.eave+.03),.0065,colors.ring);
 }
 // Ribs must not close the real roof hole created by the dragon (sectors 11–14).
 for(let k=0;k<20;k+=2){
  if(k>=11&&k<=14)continue;
  const a=TAU*(k+.5)/20;
  add('tent:rib:'+k,'roof-rib',modelPoint(t,root,a,t.eave+.03),
   modelPoint(t,.20*t.radius,a,t.eave+t.rise*.82),.008,colors.ring);
 }
 // The existing tent entry is the actual missing wall sector, not a decorative doorway.
 const door=window.AstralCameraD08e?.doorRoute?.(t);
 const routes=[];
 if(door){
  const a=[door.threshold[0],t.center[1],door.threshold[2]];
  const b=[door.outside[0],t.center[1],door.outside[2]];
  out.push(...strip(a,b,.135,colors.path));
  routes.push({id:'tent:front-walk',from:a,to:b,passage:'existing tent door'});
  const houses=(window.AstralSceneObjects?.serialize?.()||[]).filter(x=>x?.model==='house');
  for(const h of houses.slice(0,12)){
   const pos=window.AstralSceneObjects?.position?.(h)||h.position;
   if(!finite(pos))continue;
   const porch=[pos[0],pos[1],pos[2]+.36];
   const vx=porch[0]-b[0],vz=porch[2]-b[2],ll=vx*vx+vz*vz;
   const u=ll?clamp(((t.center[0]-b[0])*vx+(t.center[2]-b[2])*vz)/ll,0,1):0;
   const near=[b[0]+u*vx,b[2]+u*vz];
   const clearance=Math.hypot(near[0]-t.center[0],near[1]-t.center[2])-t.radius;
   if(clearance<.09)continue;
   out.push(...strip(b,porch,.068,colors.path,.003));
   routes.push({id:'yard:path:'+h.id,from:copy(b),to:porch,clearance,houseId:h.id});
  }
 }
 if(out.length>MAX)return{parts:[],faces:[],sockets:[],paths:[],error:'triangle-cap'};
 return{parts:p,faces:out,sockets:p.flatMap(item=>item.magnets.map(m=>({partId:item.id,...m}))),paths:routes};
}
function configure(data){
 const tentative=window.AstralTentD08c1?.cleanTent?.(data);
 const serialized=JSON.stringify(tentative)+':'+(window.AstralSceneObjects?.serialize?.().filter(x=>x?.model==='house').map(x=>x.id+JSON.stringify(x.position)).join('|')||'');
 if(serialized===current)return!!tentative;
 current=serialized;
 const all=generate(tentative,showRoofCut);parts=all.parts;faces=all.faces;sockets.length=0;sockets.push(...all.sockets);
 return!!tentative;
}
function invalidate(){window.AstralAnimationBridge?.invalidate?.()}
function setActive(value){active=value!==false;invalidate();return active}
function setRoofCut(value){showRoofCut=value===true;invalidate();return showRoofCut}
function render(parent){
 const d=document.createElement('details'),s=document.createElement('summary');s.textContent=tr('🏗 Teltta, piha ja talon huoneet','🏗 Tent, yard and rooms');d.append(s);
 const note=document.createElement('p');note.className='anim-note';note.textContent=tr(
 'Tukimastot, harukset, maakiilat ja ovireitti ovat oikeita XYZ-osia. Taloissa on avoin ulko-ovi ja kaksi huonetta. Huoneet eivät ole vielä rakenteellisesti laskettuja.',
 'Support poles, guy ropes, stakes and doorway are real XYZ geometry. Houses have a door opening and two rooms; no structural validation yet.');d.append(note);
 function b(fi,en,state,fn){const button=document.createElement('button');button.type='button';button.textContent=tr(fi,en);button.setAttribute('aria-pressed',String(state));
  button.style.cssText='min-height:38px;max-width:100%;margin:3px';button.onclick=()=>{const v=fn();button.setAttribute('aria-pressed',String(v));};d.append(button);}
 b('Tukirakenteet','Support structures',active,()=>setActive(!active));
 b('Katto pois / sisätilat','Roof cutaway / rooms',showRoofCut,()=>setRoofCut(!showRoofCut));
 parent.append(d);return d;
}
window.AstralArchitectureD14A=Object.freeze({version:'D14a',configure,generate,
 polygons:()=>active?faces.slice():[],
 parts:()=>parts.map(p=>({...p,start:copy(p.start),end:copy(p.end)})),
 sockets:()=>sockets.map(a=>({...a,point:copy(a.point)})),
 roofCut:()=>showRoofCut,enabled:()=>active,setActive,setRoofCut,render,
 status:()=>({enabled:active,cut:showRoofCut,parts:parts.length,triangles:faces.length})
});
})();
