/**
 * Seikka crystal quest — dragon searches the sky, gathers three crystals,
 * then returns to its home marker in the shared Liitutaulu XYZ world.
 */
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const installedQuests=new WeakMap();
const CRYSTALS=Object.freeze([
 Object.freeze({id:"azure",name:"Sininen kristalli",offset:[-8,5,-12],color:"#65dcff"}),
 Object.freeze({id:"violet",name:"Violetti kristalli",offset:[10,7,-20],color:"#c59aff"}),
 Object.freeze({id:"gold",name:"Kultainen kristalli",offset:[16,4,0],color:"#ffe18a"})
]);
function crystalFaces(crystal,center){
 const [x,y,z]=center,w=.42,h=.82,top=[x,y+h,z],bottom=[x,y-h,z];
 const ring=[[x-w,y+.08,z-w],[x+w,y+.08,z-w],[x+w,y+.08,z+w],[x-w,y+.08,z+w]];
 return ring.map((point,i)=>({name:"Seikka · "+crystal.name+" · särmä "+(i+1),actorName:"Seikka · "+crystal.name,
  sourceId:"seikka.crystal."+crystal.id+"."+i,color:crystal.color,shape:"line",width:.012,
  points:[top,point,bottom,ring[(i+1)%4]].map(p=>p.slice()),edges:[[0,1],[1,2],[2,3],[3,0]],
  skin:{kind:"solid",layout:"faces",faces:[[0,1,2,3]]}}));
}
function homeMarker(home){
 const [x,homeY,z]=home,r=1.15,h=.16,y=homeY-.56,a=[x-r,y,z-r],b=[x+r,y,z-r],c=[x+r,y,z+r],d=[x-r,y,z+r];
 const A=[x-r,y+h,z-r],B=[x+r,y+h,z-r],C=[x+r,y+h,z+r],D=[x-r,y+h,z+r];
 return [{name:"Lohikäärmeen koti · taso",sourceId:"seikka.crystal.home.top",color:"#cda95d",shape:"line",width:.01,points:[A,B,C,D],edges:[[0,1],[1,2],[2,3],[3,0]],skin:{kind:"solid",layout:"faces",faces:[[0,1,2,3]]}},
  ...[[a,b,B,A],[b,c,C,B],[c,d,D,C],[d,a,A,D]].map((points,i)=>({name:"Lohikäärmeen koti · reuna "+i,sourceId:"seikka.crystal.home.edge."+i,color:"#8e7040",shape:"line",width:.01,points,edges:[[0,1],[1,2],[2,3],[3,0]],skin:{kind:"solid",layout:"faces",faces:[[0,1,2,3]]}}))];
}
export function buildSeikkaCrystalGeometry(home){
 if(!validPoint(home))throw new TypeError("Crystal quest needs a finite home XYZ point");
 const parts=[...homeMarker(home)];
 for(const crystal of CRYSTALS)parts.push(...crystalFaces(crystal,home.map((v,i)=>v+crystal.offset[i])));
 return parts;
}
export function createSeikkaCrystalQuest({home,crystals=CRYSTALS,collectRadius=2.7,homeRadius=3.4,removeParts=()=>true}={}){
 if(!validPoint(home))throw new TypeError("Crystal quest needs a finite home XYZ point");
 const remaining=new Set(crystals.map(item=>item.id)),collected=[];let complete=false;
 function step(position,{landed=false}={}){
  if(!validPoint(position))return status();
  for(const crystal of crystals)if(remaining.has(crystal.id)){
   const target=home.map((v,i)=>v+crystal.offset[i]);
   if(distance(position,target)<=collectRadius){remaining.delete(crystal.id);collected.push(crystal.id);removeParts(["seikka.crystal."+crystal.id+"."]);}
  }
  if(remaining.size===0&&landed===true&&distance(position,home)<=homeRadius)complete=true;
  return status();
 }
 function status(){return Object.freeze({total:crystals.length,collected:collected.length,remaining:[...remaining],collectedIds:[...collected],home:home.slice(),complete});}
 return Object.freeze({step,status});
}
export function installSeikkaCrystalQuest(editor,{home}={}){
 if(!editor||typeof editor.addParts!=="function"||typeof editor.removePartsBySourceIds!=="function")return {ok:false,reason:"crystal-geometry-api-unavailable"};
 if(installedQuests.has(editor))return installedQuests.get(editor);
 const parts=buildSeikkaCrystalGeometry(home);
 if(editor.addParts(parts)!==true)return {ok:false,reason:"crystal-geometry-insertion-failed"};
 const quest=createSeikkaCrystalQuest({home,removeParts:prefixes=>editor.removePartsBySourceIds(prefixes)});
 const installed={ok:true,home:home.slice(),crystals:CRYSTALS.map(item=>item.id),quest};
 installedQuests.set(editor,installed);return installed;
}
