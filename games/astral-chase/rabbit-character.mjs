// Shared Astral rabbit character definition.
// One rig drives the game renderer and exports editable native Liitutaulu strokes.
import {buildRabbitRig,composeRabbitTransform,composeRabbitJointTransform} from "./rabbit-rig.mjs";
const multiply=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const transformPoint=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const LABELS=Object.freeze({
 pelvis:"Lantio",torso:"Vartalo",chest:"Rintakehä",neck:"Kaula",head:"Pää",muzzle:"Kuono",nose:"Nenä",
 eye_left:"Vasen silmä",eye_right:"Oikea silmä",eye_glint_left:"Vasemman silmän valo",eye_glint_right:"Oikean silmän valo",
 ear_left:"Vasen korva",ear_right:"Oikea korva",ear_inner_left:"Vasemman korvan sisus",ear_inner_right:"Oikean korvan sisus",
 tail:"Häntä",shoulder_left:"Vasen olkapää",shoulder_right:"Oikea olkapää",upper_arm_left:"Vasen yläeturaaja",
 upper_arm_right:"Oikea yläeturaaja",elbow_left:"Vasen kyynärnivel",elbow_right:"Oikea kyynärnivel",
 forearm_left:"Vasen etusääri",forearm_right:"Oikea etusääri",front_paw_left:"Vasen etutassu",front_paw_right:"Oikea etutassu",
 hip_left:"Vasen lonkka",hip_right:"Oikea lonkka",thigh_left:"Vasen reisiosa",thigh_right:"Oikea reisiosa",
 knee_left:"Vasen polvi",knee_right:"Oikea polvi",shin_left:"Vasen takasääri",shin_right:"Oikea takasääri",
 hind_paw_left:"Vasen takatassu",hind_paw_right:"Oikea takatassu"
});
export const RABBIT_CHARACTER_SCHEMA="astral.character.rabbit.v1";
export const RABBIT_CHARACTER_ID="astral-rabbit-01";
export function buildRabbitCharacter(state={}){
 const rig=buildRabbitRig(state);
 return Object.freeze({
  schema:RABBIT_CHARACTER_SCHEMA,id:RABBIT_CHARACTER_ID,name:"Astralin pupu",
  version:1,rig,materials:[
   {id:"rabbit-fur",name:"Pupun turkki",color:"#e8dcc8",texture:"procedural-fur"},
   {id:"rabbit-cream",name:"Vaalea turkki",color:"#fff0dc",texture:"procedural-fur"},
   {id:"rabbit-pink",name:"Vaaleanpunainen",color:"#e87991",texture:null},
   {id:"rabbit-dark",name:"Silmät ja yksityiskohdat",color:"#302a29",texture:null},
   {id:"rabbit-white",name:"Valoheijastus",color:"#ffffff",texture:null}
  ],
  metadata:{editable:true,rigType:"parented-skeleton",jointCount:rig.length,source:"Astral Chase"}
 });
}
function ellipsoidLines(matrix,segments=12){
 const points=[],edges=[];
 for(const plane of [0,1,2]){
  const start=points.length;
  for(let i=0;i<segments;i++){
   const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a);
   const p=plane===0?[c,s,0]:plane===1?[c,0,s]:[0,c,s];
   points.push(transformPoint(matrix,p));
   edges.push([start+i,start+(i+1)%segments]);
  }
 }
 return{points,edges};
}
export function toLiitutauluStrokes(characterOrState={},options={}){
 const character=characterOrState?.schema===RABBIT_CHARACTER_SCHEMA?characterOrState:buildRabbitCharacter(characterOrState);
 const factor=Number.isFinite(options.scale)&&options.scale>0?options.scale:.43;
 const origin=Array.isArray(options.origin)&&options.origin.length===3?options.origin:[0,0,0];
 const world=new Map(),strokes=[];
 for(const bone of character.rig){
  const parent=bone.parent?world.get(bone.parent):new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const matrix=multiply(parent,composeRabbitTransform(bone.transform));
  const jointLocal=bone.name==="root"?composeRabbitTransform(bone.transform):composeRabbitJointTransform(bone.transform);
  world.set(bone.name,multiply(parent,jointLocal));
  if(bone.shape==="none")continue;
  const geometry=ellipsoidLines(matrix);
  const points=geometry.points.map(p=>p.map((v,i)=>+(v*factor+origin[i]).toFixed(6)));
  const label=LABELS[bone.name]||bone.name.replaceAll("_"," ");
  strokes.push({
   name:label+" · Pupu",shape:"sphere",points,edges:geometry.edges,color:bone.color==="rabbit"?"#e8dcc8":bone.color==="cream"?"#fff0dc":bone.color==="pink"?"#e87991":bone.color==="dark"?"#302a29":"#ffffff",
   actorName:character.name,sourceId:"astral-rabbit-01:"+bone.name,libraryModel:RABBIT_CHARACTER_ID,
   jointName:bone.name,parentJoint:bone.parent,material:bone.color==="rabbit"?"rabbit-fur":bone.color==="cream"?"rabbit-cream":bone.color==="pink"?"rabbit-pink":bone.color==="dark"?"rabbit-dark":"rabbit-white",
   editable:true
  });
 }
 return strokes;
}

export const RABBIT_LIBRARY_KEY="astral.character.library.rabbit.v1";
// Convert edited Liitutaulu body-part geometry into game-local ellipsoids.
// The source drawing may be positioned anywhere on the board; normalize it
// around its bounds so the rabbit keeps a predictable game scale.
export function toGameRabbitParts(packet){
 if(!packet||packet.schema!==RABBIT_LIBRARY_KEY||!Array.isArray(packet.strokes)||!packet.strokes.length)return [];
 const valid=packet.strokes.filter(s=>Array.isArray(s.points)&&s.points.length>=3&&s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)));
 if(!valid.length)return [];
 const all=valid.flatMap(s=>s.points),min=[0,1,2].map(i=>Math.min(...all.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...all.map(p=>p[i])));
 const center=min.map((v,i)=>(v+max[i])/2),height=Math.max(max[1]-min[1],.001),scale=1.55/height;
 return valid.map(s=>{
  const lo=[0,1,2].map(i=>Math.min(...s.points.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...s.points.map(p=>p[i])));
  const c=lo.map((v,i)=>(v+hi[i])/2);
  const radii=lo.map((v,i)=>Math.max((hi[i]-v)*.5*scale,.012));
  const color=typeof s.color==="string"?s.color:"#e8dcc8";
  return {
   name:s.jointName||s.name||"osa",
   jointName:s.jointName||null,
   parentJoint:s.parentJoint||null,
   sourceCharacterId:s.sourceCharacterId||s.sourceId||null,
   libraryModel:s.libraryModel||RABBIT_CHARACTER_ID,
   material:s.material||"rabbit-fur",
   editable:s.editable!==false,
   position:[(c[0]-center[0])*scale,(c[1]-min[1])*scale+.08,-(c[2]-center[2])*scale],
   scale:radii,color
  };
 });
}
let cachedStorage=null,cachedRaw=null,cachedEditedParts=[];
export function readEditedRabbitParts(storage){
 try{
  const source=storage??globalThis.localStorage;
  const raw=source?.getItem?.(RABBIT_LIBRARY_KEY);if(!raw)return [];
  if(source===cachedStorage&&raw===cachedRaw)return cachedEditedParts;
  cachedStorage=source;cachedRaw=raw;cachedEditedParts=toGameRabbitParts(JSON.parse(raw));
  return cachedEditedParts;
 }catch(_){return []}
}

const invertAffine=m=>{
 const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10];
 const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=c*h-b*i,E=a*i-c*g,F=b*g-a*h,G=b*f-c*e,H=c*d-a*f,I=a*e-b*d;
 const det=a*A+b*B+c*C;
 if(!Number.isFinite(det)||Math.abs(det)<1e-10)return null;
 const q=1/det,o=new Float32Array(16);
 o[0]=A*q;o[4]=D*q;o[8]=G*q;
 o[1]=B*q;o[5]=E*q;o[9]=H*q;
 o[2]=C*q;o[6]=F*q;o[10]=I*q;
 const x=m[12],y=m[13],z=m[14];
 o[12]=-(o[0]*x+o[4]*y+o[8]*z);
 o[13]=-(o[1]*x+o[5]*y+o[9]*z);
 o[14]=-(o[2]*x+o[6]*y+o[10]*z);
 o[15]=1;return o;
};
const transformPosition=(m,p)=>[
 m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],
 m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],
 m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]
];
// Rebuild editable geometry as local joint transforms. This keeps the original
// animation rig active while applying the edited joint centers and proportions.
const editedRigCache=new WeakMap();
function buildRetargetedRabbitRest(parts){
 const rest=buildRabbitRig({tick:0,player:{facing:"right",jumping:false}});
 const originalWorld=new Map(),bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
 for(const bone of rest){
  const parent=bone.parent?originalWorld.get(bone.parent):new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const matrix=multiply(parent,composeRabbitTransform(bone.transform));
  const jointLocal=bone.name==="root"?composeRabbitTransform(bone.transform):composeRabbitJointTransform(bone.transform);
  originalWorld.set(bone.name,multiply(parent,jointLocal));
  if(bone.shape==="none")continue;
  for(const p of ellipsoidLines(matrix).points)for(let axis=0;axis<3;axis++){
   bounds.min[axis]=Math.min(bounds.min[axis],p[axis]);
   bounds.max[axis]=Math.max(bounds.max[axis],p[axis]);
  }
 }
 const modelScale=1.55/Math.max(bounds.max[1]-bounds.min[1],.001);
 const centerX=(bounds.min[0]+bounds.max[0])/2,centerZ=(bounds.min[2]+bounds.max[2])/2;
 const restRootTransform={
  position:[-centerX*modelScale,.08-bounds.min[1]*modelScale,centerZ*modelScale],
  rotation:[0,0,0],scale:[modelScale,modelScale,-modelScale]
 };
 const byJoint=new Map(parts.filter(p=>p&&typeof p.jointName==="string").map(p=>[p.jointName,p]));
 const retargetedRestWorld=new Map(),retargetedLocal=new Map();
 for(const bone of rest){
  if(!bone.parent){
   retargetedLocal.set(bone.name,restRootTransform);
   retargetedRestWorld.set(bone.name,composeRabbitTransform(restRootTransform));
   continue;
  }
  const edited=byJoint.get(bone.name),parentRest=retargetedRestWorld.get(bone.parent);
  let transform=bone.transform;
  if(edited&&edited.position?.length===3&&edited.scale?.length===3){
   const inverse=invertAffine(parentRest);
   const localPosition=inverse?transformPosition(inverse,edited.position):bone.transform.position;
   const before=multiply(parentRest,composeRabbitTransform(bone.transform));
   const basePoints=ellipsoidLines(before).points;
   const baseMin=[0,1,2].map(i=>Math.min(...basePoints.map(p=>p[i])));
   const baseMax=[0,1,2].map(i=>Math.max(...basePoints.map(p=>p[i])));
   const baseRadii=baseMin.map((v,i)=>Math.max((baseMax[i]-v)*.5,.001));
   const scale=bone.transform.scale.map((v,i)=>v*Math.max(.05,Math.min(10,edited.scale[i]/baseRadii[i])));
   transform={...bone.transform,position:localPosition,scale};
  }
  retargetedLocal.set(bone.name,transform);
  retargetedRestWorld.set(bone.name,multiply(parentRest,composeRabbitJointTransform(transform)));
 }
 return {restRootTransform,retargetedLocal};
}
export function buildGameRabbitRig(state={},parts=[]){
 const animated=buildRabbitRig(state);
 if(!Array.isArray(parts)||!parts.length)return animated;
 let cached=editedRigCache.get(parts);
 if(!cached){cached=buildRetargetedRabbitRest(parts);editedRigCache.set(parts,cached)}
 const root=cached.restRootTransform,animatedRoot=animated[0];
 const rootTransform={
  ...root,
  position:[root.position[0],root.position[1]+((animatedRoot?.transform.position?.[1])||0)*root.scale[1],root.position[2]],
  rotation:animatedRoot?.transform.rotation||[0,0,0]
 };
 return animated.map(bone=>{
  const restTransform=cached.retargetedLocal.get(bone.name)||bone.transform;
  const transform=bone.parent?{...restTransform,rotation:bone.transform.rotation}:rootTransform;
  return {...bone,transform};
 });
}
