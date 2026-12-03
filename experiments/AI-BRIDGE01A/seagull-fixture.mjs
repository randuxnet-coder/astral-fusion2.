// Fixed local example: an editable native project, not an AI-service response.
// Generate with: node experiments/AI-BRIDGE01A/seagull-fixture.mjs
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createProjectStorage} from '../SCENE-CLOCK01/project-storage.mjs';

export const gullGroup='n3-xyz-ai-lokki';
const n=x=>Math.abs(x)<.000001?0:+x.toFixed(5);
function edges(faces){
 const es=new Map();
 for(const f of faces)for(let i=0;i<f.length;i++){
  const a=f[i],b=f[(i+1)%f.length],e=a<b?[a,b]:[b,a];es.set(e.join(','),e);
 }
 return [...es.values()];
}
function mesh(id,name,color,points,faces,jointRig){
 const sourceId='ai-lokki-'+id;
 return {name,actorName:'Lokki',sourceId,_b13cUID:sourceId,_n3:gullGroup,plane:1,shape:'polyline',color,width:.0025,
  points:points.map(p=>p.map(n)),edges:edges(faces),skin:{kind:'solid',layout:'faces',faces},
  jointRig:jointRig??{id,parent:'body',pivotIndex:0}};
}
function oval(id,name,color,[x,y,z],[a,b,c],rig,segments=12,rings=5){
 const points=[[x,y+b,z]],faces=[];
 for(let j=1;j<rings;j++){
  const p=j*Math.PI/rings;
  for(let i=0;i<segments;i++){
   const t=i*Math.PI*2/segments;
   points.push([x+a*Math.sin(p)*Math.cos(t),y+b*Math.cos(p),z+c*Math.sin(p)*Math.sin(t)]);
  }
 }
 const last=points.push([x,y-b,z])-1;
 for(let i=0;i<segments;i++){
  const k=(i+1)%segments;faces.push([0,1+k,1+i]);
  for(let j=0;j<rings-2;j++){
   const a=1+j*segments+i,b=1+j*segments+k,c=b+segments,d=a+segments;
   faces.push([a,b,d],[b,c,d]);
  }
  faces.push([last,last-segments+i,last-segments+k]);
 }
 return mesh(id,name,color,points,faces,rig);
}
export function seagullProject(){
 const parts=[
  oval('body','Runko','#f4f4ef',[0,.36,0],[.37,.135,.15],{id:'body',parent:null,pivotIndex:0}),
  oval('head','Pää','#fffdf4',[.31,.45,0],[.16,.124,.108]),
  mesh('beak','Nokka','#e5b743',[[.415,.435,-.055],[.415,.435,.055],[.425,.49,0],[.646,.445,0],[.42,.408,0]],
   [[0,2,3],[2,1,3],[1,4,3],[4,0,3],[0,4,1],[0,1,2]]),
  oval('eye-l','Vasen silmä','#232935',[.382,.489,.092],[.023,.024,.014],null,8,3),
  oval('eye-r','Oikea silmä','#232935',[.382,.489,-.092],[.023,.024,.014],null,8,3),
  mesh('tail','Pyrstö','#e3e7e9',[[-.23,.37,-.085],[-.23,.37,.085],[-.57,.412,.12],[-.62,.414,0],[-.57,.412,-.12]],
   [[0,1,3],[1,2,3],[0,3,4]])
 ];
 const jointTracks=[];
 for(const [suffix,side,sign] of [['l','Vasen',1],['r','Oikea',-1]]){
  const half=(coords)=>coords.map(([x,y,z])=>[x,y,z*sign]);
  const faces=triangles=>sign===1?triangles:triangles.map(face=>[...face].reverse());
  parts.push(mesh('wing-'+suffix,side+' siipi','#aebaca',
   half([[.065,.413,.103],[.19,.416,.14],[.13,.46,.54],[-.165,.451,.765],[-.295,.402,.41],[-.192,.386,.134]]),
   faces([[0,1,2],[0,2,4],[2,3,4],[0,4,5]]),
   {id:'wing-'+suffix,parent:'body',pivotIndex:0,limits:{x:[-48,48]}}));
  parts.push(mesh('tip-'+suffix,side+' siivenkärki','#344053',
   half([[.13,.46,.54],[-.188,.427,1.105],[-.272,.42,1.04],[-.265,.43,.906],[-.165,.451,.765]]),
   faces([[0,1,4],[1,2,4],[2,3,4]]),
   {id:'tip-'+suffix,parent:'wing-'+suffix,pivotIndex:0}));
  jointTracks.push({partId:'ai-lokki-wing-'+suffix,axis:'x',loop:true,
   keys:[{t:0,deg:0},{t:.34,deg:-39*sign},{t:.75,deg:21*sign},{t:1.15,deg:0}]});
 }
 const state=createProjectStorage({getItem:()=>null}).snapshot();
 state['astral.3d.draft.02cl.v1']=JSON.stringify({version:1,planes:[{id:1,yaw:-.12,pitch:-.16}],strokes:parts,
  anchors3d:{version:1,active:null,target:null,nextUid:1,A:null,B:null}});
 const actor='group:'+gullGroup;
 state['astral.animation.scene.d05a.v1']=JSON.stringify({version:1,entries:[{id:actor,clip:'idle',start:0,position:[0,0,0],
  rotation:[0,0,0],layers:[],jointTracks}],objects:[{id:'campfire',model:'campfire',enabled:false,position:[0,-.5,0],anchor:null}],
  routes:[],timeline:null,circus:null,clock09:{version:1,clips:[
   {id:'scene-1',kind:'actor/'+actor,name:'Lokki · siiveniskut',actors:[actor],start:0,duration:12,motion:'idle'}
  ]}});
 return {schema:'astral.project.scene.d16zk.v1',registryVersion:1,name:'Lokki · paikallinen XYZ-koe',
  created:'2026-12-03T00:00:00.000Z',state,resources:{threeMF:{},assembly:[]}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 fs.writeFileSync(new URL('./Astral-Lokki-XYZ.json',import.meta.url),JSON.stringify(seagullProject(),null,2)+'\n');
}
