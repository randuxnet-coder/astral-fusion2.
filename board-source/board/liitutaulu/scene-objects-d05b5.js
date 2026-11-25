/* Static instances share the animation scene and its XYZ renderer. */
(()=>{'use strict';
const houses=new Map(), limit=24;
const camp=window.AstralCampfire;
const clone=value=>JSON.parse(JSON.stringify(value));
let draft=null;
function transform(value){
 if(!Array.isArray(value?.position)||value.position.length!==3||
    !value.position.every(n=>Number.isFinite(n)&&Math.abs(n)<=12))return null;
 const a=value.anchor;
 return {position:value.position.slice(),anchor:a&&typeof a.uid==='string'&&
 ['start','middle','end'].includes(a.role)?{uid:a.uid,role:a.role}:null};
}
function add(){
 if(houses.size>=limit)return null;
 let n=1;while(houses.has('house:'+n))n++;
 const id='house:'+n;
 houses.set(id,{id,model:'house',position:[((n-1)%5-1)*.85,-.55,Math.floor((n-1)/5)*.85],anchor:null});
 return id;
}
function record(id){
 if(id==='campfire')return {id,model:'campfire',...camp.config()};
 return houses.has(id)?clone(houses.get(id)):null;
}
function move(id,value){
 const pose=transform(value);
 if(!pose)return false;
 if(id==='campfire')return camp.edit(pose);
 if(!houses.has(id))return false;
 Object.assign(houses.get(id),pose);return true;
}
function serialize(){return [record('campfire'),...Array.from(houses.values(),clone)];}
function restore(objects,legacy){
 houses.clear();draft=null;
 const list=Array.isArray(objects)?objects:[];
 const c=list.find(o=>o?.id==='campfire'&&o.model==='campfire');
 camp.restoreConfig(c||legacy||{enabled:false,position:[0,-.5,0],anchor:null});
 for(const obj of list){
  if(houses.size>=limit)break;
  if(obj?.model!=='house'||!/^house:[1-9]\d{0,5}$/.test(obj.id)||houses.has(obj.id))continue;
  const pose=transform(obj);if(pose)houses.set(obj.id,{id:obj.id,model:'house',...pose});
 }
}
function position(obj){
 const a=obj.anchor;
 return (a&&window.AstralChalkboardXYZ3D?.anchors(a.uid)?.find(p=>p.role===a.role)?.point)||obj.position;
}
// Shared local vertices, gables and sloped roof. Translate only for each instance.
const points=[[-.30,0,-.24],[.30,0,-.24],[.30,0,.24],[-.30,0,.24],
 [-.30,.43,-.24],[.30,.43,-.24],[.30,.43,.24],[-.30,.43,.24],[0,.68,-.24],[0,.68,.24]];
const wall=[.82,.62,.40],roof=[.53,.19,.11];
const mesh=[[0,1,5,wall],[0,5,4,wall],[1,2,6,wall],[1,6,5,wall],[2,3,7,wall],[2,7,6,wall],
 [3,0,4,wall],[3,4,7,wall],[4,5,8,wall],[6,7,9,wall],[4,8,9,roof],[4,9,7,roof],[8,5,6,roof],[8,6,9,roof]];
/* ASTRAL D14a: actual house door gap and two interior rooms in the SAME XYZ shell. */
const d14aRoofFaces=new Set(mesh.slice(8,14));
// Replace only two opaque front-wall triangles; doorway exists in actual mesh.
const d14aFront=mesh.filter(f=>(f[0]===2&&f[1]===3&&f[2]===7)||(f[0]===2&&f[1]===7&&f[2]===6));
if(d14aFront.length!==2)throw Error('D14a house front geometry changed');
for(const face of d14aFront)mesh.splice(mesh.indexOf(face),1);
const d14aWall=[.82,.62,.40],d14aInterior=[.69,.64,.53],d14aFloor=[.52,.46,.34];
function d14aQuad(x0,y0,z0,x1,y1,z1,color,plane){
 const start=points.length;
 let corners;
 if(plane==='xy')corners=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]];
 else if(plane==='xz')corners=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]];
 else corners=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]];
 points.push(...corners);
 mesh.push([start,start+1,start+2,color],[start,start+2,start+3,color]);
}
// Door opening (x=-.055…+.055, y=0…+.21); not a texture.
d14aQuad(-.30,0,.24,-.055,.43,.24,d14aWall);
d14aQuad(.055,0,.24,.30,.43,.24,d14aWall);
d14aQuad(-.055,.21,.24,.055,.43,.24,d14aWall);
// Two connected rooms: entrance at +Z, living/work room at -Z.
// Partition has an actual 0.18-wide walk-through doorway.
d14aQuad(-.30,0,0,-.09,.41,0,d14aInterior);
d14aQuad(.09,0,0,.30,.41,0,d14aInterior);
d14aQuad(-.09,.25,0,.09,.41,0,d14aInterior);
d14aQuad(-.30,.002,-.24,.30,.002,.24,d14aFloor,'xz');
function d14aRooms(houseId){
 const obj=houses.get(houseId);if(!obj)return[];
 const p=position(obj);
 return[
  {id:houseId+':entry',name:'Eteinen',center:[p[0],p[1]+.08,p[2]+.13],entrance:{width:.11,height:.21}},
  {id:houseId+':living',name:'Oleskelu ja askareet',center:[p[0],p[1]+.08,p[2]-.13],entrance:{width:.18,height:.25}}
 ];
}



function frontPanel(x,y,width,height,color){
 const start=points.length,z=.241;
 points.push([x,y,z],[x+width,y,z],[x+width,y+height,z],[x,y+height,z]);
 mesh.push([start,start+1,start+2,color],[start,start+2,start+3,color]);
}
/* D14a: removed door rectangle, preserving the actual XYZ portal opening. */
for(const x of [-.23,.13])for(const y of [.12,.30])frontPanel(x,y,.09,.075,[.96,.83,.49]);
function polygons(){
 if(!camp.status().preview)return [];
 const faces=[];
 for(const obj of houses.values()){
  const at=draft?.id===obj.id?draft.position:position(obj);
  const v=points.map(p=>p.map((n,i)=>n+at[i]));
  for(const face of mesh){
   if(window.AstralArchitectureD14A?.roofCut?.()&&d14aRoofFaces.has(face))continue;
   const [a,b,c,color]=face;faces.push({v:[v[a],v[b],v[c]],c:color});
  }
 }
 return faces;
}
window.AstralSceneObjects=Object.freeze({add,move,record,restore,serialize,position,polygons,
 ids:()=>Array.from(houses.keys()),rooms:d14aRooms,limit,preview:d=>{draft=d;}});
})();