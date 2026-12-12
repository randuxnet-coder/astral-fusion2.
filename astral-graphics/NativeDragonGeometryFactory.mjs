const EPSILON=1e-9;
const vec=(a,b)=>a.map((v,i)=>b[i]-v);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);return n<EPSILON?null:mul(a,1/n);};

/**
 * Renderer-side extraction of the three primitive kinds used by the original
 * AstralDragonParts source. Geometry formulas and anchor convention mirror
 * b13c5Compute in board-source/board/liitutaulu/02cz-3d.js.
 */
export function computeAstralDragonPrimitive(kind,A,B,adjust=0.45){
  if(!["sphere","cylinder","cone"].includes(kind)||!Array.isArray(A)||!Array.isArray(B)||
     A.length!==3||B.length!==3||![...A,...B].every(Number.isFinite))return null;
  const L=Math.hypot(...vec(A,B));
  if(!Number.isFinite(L)||L<0.001||L>200)return null;
  const u=norm(vec(A,B)),ref=Math.abs(u[2])>0.91?[0,1,0]:[0,0,1];
  const v=norm(cross(u,ref)),w=norm(cross(u,v));
  if(!v||!w)return null;
  const mid=mul(add(A,B),0.5),adj=Math.max(0.15,Math.min(0.85,Number(adjust)||0.45));
  const points=[],edges=[];
  const node=q=>(points.push(q.map(x=>+x.toFixed(7))),points.length-1);
  const edge=(a,b)=>{if(a!==b)edges.push([a,b]);};
  const cycle=ids=>ids.forEach((id,i)=>edge(id,ids[(i+1)%ids.length]));
  function ring(center,radU,radV,U,V,count=40){
    const ids=[];
    for(let i=0;i<count;i++){
      const angle=2*Math.PI*i/count;
      ids.push(node(add(add(center,mul(U,radU*Math.cos(angle))),mul(V,radV*Math.sin(angle)))));
    }
    cycle(ids);
    return ids;
  }
  if(kind==="sphere"){
    const radius=L*0.5;
    ring(mid,radius,radius,mul(u,-1),v,40);
    ring(mid,radius,radius,mul(u,-1),w,40);
    ring(mid,radius,radius,v,w,40);
  }else{
    const radius=L*adj*0.56,count=24;
    const aCenter=node(A),bCenter=node(B),start=[];
    for(let i=0;i<count;i++){
      const angle=2*Math.PI*i/count;
      start.push(node(add(add(A,mul(v,radius*Math.cos(angle))),mul(w,radius*Math.sin(angle)))));
    }
    cycle(start);
    if(kind==="cylinder"){
      const end=[];
      for(let i=0;i<count;i++){
        const angle=2*Math.PI*i/count;
        end.push(node(add(add(B,mul(v,radius*Math.cos(angle))),mul(w,radius*Math.sin(angle)))));
      }
      cycle(end);
      for(let i=0;i<count;i++)edge(start[i],end[i]);
      for(let i=0;i<count;i+=6){edge(aCenter,start[i]);edge(bCenter,end[i]);}
      edge(aCenter,bCenter);
    }else{
      for(let i=0;i<count;i++)edge(start[i],bCenter);
      for(let i=0;i<count;i+=6)edge(aCenter,start[i]);
      edge(aCenter,bCenter);
    }
  }
  if(!points.length||!edges.length||!points.every(p=>p.length===3&&p.every(Number.isFinite)))return null;
  return {points,edges,shape:kind};
}
