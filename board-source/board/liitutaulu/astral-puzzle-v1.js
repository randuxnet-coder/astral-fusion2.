/* Astral assembly V1: local geometry review, not a physics calculator. */
(function(root){
'use strict';
const isNum=x=>Number.isFinite(x)&&Math.abs(x)<1000000;
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(isNum);
const meshesOf=p=>Array.isArray(p?.meshes)?p.meshes:[];
function vertexBounds(part){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const m of meshesOf(part)){const a=m?.positions;if(!a||a.length%9||a.length>7500000)continue;
  for(let i=0;i<a.length;i+=3){for(let k=0;k<3;k++){const n=Number(a[i+k]);if(!isNum(n))continue;min[k]=Math.min(min[k],n);max[k]=Math.max(max[k],n);}}
 }
 return min.every(isNum)&&max.every(isNum)?{min,max}:null;
}
function analyze(part){
 const stats={triangles:0,degenerate:0,boundaryEdges:0,nonManifoldEdges:0,inconsistentEdges:0,sourceComplete:part?.complete===true,watertight:false};
 const edges=new Map(),eps=1e-5,vertex=p=>p.map(v=>Math.round(v/eps)).join(',');
 const add=(a,b)=>{const ka=vertex(a),kb=vertex(b);if(ka===kb)return;const sorted=ka<kb?ka+'|'+kb:kb+'|'+ka,orientation=ka<kb?1:-1;
  const prior=edges.get(sorted);if(prior){prior.count++;prior.winding+=orientation;}else edges.set(sorted,{count:1,winding:orientation});};
 for(const mesh of meshesOf(part)){const x=mesh.positions;if(!x||x.length%9||x.length>7500000)continue;
  for(let i=0;i<x.length;i+=9){
   const a=Array.from(x.slice(i,i+3)),b=Array.from(x.slice(i+3,i+6)),c=Array.from(x.slice(i+6,i+9));
   if(![...a,...b,...c].every(isNum)){stats.degenerate++;continue;}
   const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(Math.hypot(...n)<1e-10){stats.degenerate++;continue;}
   stats.triangles++;add(a,b);add(b,c);add(c,a);
  }
 }
 for(const e of edges.values()){if(e.count===1)stats.boundaryEdges++;else if(e.count!==2)stats.nonManifoldEdges++;else if(e.winding!==0)stats.inconsistentEdges++;}
 stats.watertight=stats.sourceComplete&&stats.triangles>0&&stats.degenerate===0&&stats.boundaryEdges===0&&stats.nonManifoldEdges===0&&stats.inconsistentEdges===0;
 return stats;
}
function preview(part,maxEdges=950){
 const meshes=meshesOf(part).filter(m=>m?.positions&&m.positions.length>=9),points=[],edges=[],seen=new Map(),out=new Set();
 const scale=.58,vertsMax=2950,max=Math.max(80,Math.min(1400,maxEdges));
 const vtx=coords=>{if(!coords.every(isNum))return -1;const vals=coords.map(q=>Math.round(q*scale*100000)/100000),key=vals.map(q=>Math.round(q*10000)).join(':');
  if(seen.has(key))return seen.get(key);if(points.length>=vertsMax)return -1;
  const i=points.length;points.push(vals);seen.set(key,i);return i;};
 const total=meshes.reduce((n,m)=>n+m.positions.length/9,0);
 if(total<1)return null;
 let visited=0;
 for(const m of meshes){
  const arr=m.positions,n=Math.floor(arr.length/9),budget=Math.max(4,Math.floor(max*n/Math.max(1,total))),step=Math.max(1,Math.ceil(n/Math.ceil(budget/3)));
  for(let t=0;t<n;t+=step){const off=t*9,ix=[];
   for(let k=0;k<3;k++)ix.push(vtx([Number(arr[off+k*3]),Number(arr[off+k*3+1]),Number(arr[off+k*3+2])]));
   if(ix.includes(-1))continue;
   for(const [a,b] of [[0,1],[1,2],[2,0]]){if(edges.length>=max)break;const i=ix[a],j=ix[b];if(i===j)continue;
    const key=Math.min(i,j)+':'+Math.max(i,j);if(out.has(key))continue;out.add(key);edges.push([i,j]);}
   if(edges.length>=max)break;
  }
  visited+=n;if(edges.length>=max)break;
 }
 return edges.length?{plane:1,shape:'assembly',color:'#70e9d4',width:.003,points,edges,
  assemblyKey:part.key,assemblyId:part.id,assemblyLabel:part.label,sourceWorldUnit:'reactor-render-unit',
  previewOnly:true,sourceTriangles:total}:null;
}
function exportStl(part,scale){
 if(!isNum(scale)||scale<=0||scale>1e7)throw Error('Mittakaava mm/yksikkö on määriteltävä ensin.');
 const stat=analyze(part);if(!stat.watertight)throw Error('3D-verkko ei ole suljettu, yhtenäisesti suunnattu ja täydellinen. STL-vienti estetty.');
 const bytes=84+50*stat.triangles,buffer=new ArrayBuffer(bytes),view=new DataView(buffer);
 const title='ASTRAL '+String(part.id||'OSA').slice(0,55),ascii=new TextEncoder().encode(title);new Uint8Array(buffer,0,Math.min(80,ascii.length)).set(ascii.slice(0,80));
 view.setUint32(80,stat.triangles,true);let off=84;
 for(const mesh of meshesOf(part)){const a=mesh.positions;
  for(let i=0;i<a.length;i+=9){
   const p=[a[i],a[i+1],a[i+2]],q=[a[i+3],a[i+4],a[i+5]],r=[a[i+6],a[i+7],a[i+8]];
   const u=q.map((v,k)=>v-p[k]),v=r.map((v,k)=>v-p[k]),c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...c)||1;
   for(let k=0;k<3;k++){view.setFloat32(off,c[k]/len,true);off+=4;}
   for(const vert of [p,q,r])for(let k=0;k<3;k++){view.setFloat32(off,vert[k]*scale,true);off+=4;}
   view.setUint16(off,0,true);off+=2;
  }
 }
 if(off!==bytes)throw Error('STL-tiedoston koko ei täsmää.');
 return new Uint8Array(buffer);
}
function manifest(parts,scale){
 return {schema:'ASTRAL_ASSEMBLY_PUZZLE_V1',version:1,units:scale>0?'mm':'reactor-render-unit',
  mmPerWorldUnit:scale>0?scale:null,exportedAt:new Date().toISOString(),
  scope:'non-physical-screening-and-prototyping',printReady:false,
  parts:parts.map(p=>({key:p.key,id:p.id,label:p.label,group:p.group,chamberGeometry:p.chamberGeometry,
   positionFrame:'reactor-world',bounds:vertexBounds(p),meshCount:meshesOf(p).length,
   sourceTriangles:p.sourceTriangles,copiedTriangles:p.copiedTriangles,sourceComplete:p.complete,
   assemblyReference:p.assemblyReference||null,joints:p.joints||[],
   printCheck:'evaluate STL manifold, scale, clearances, assembly sequence before manufacture'}))};
}
const api=Object.freeze({analyze,preview,exportStl,manifest,vertexBounds});
if(typeof module==='object'&&module.exports)module.exports=api;
root.AstralPuzzleV1=api;
})(typeof window!=='undefined'?window:globalThis);