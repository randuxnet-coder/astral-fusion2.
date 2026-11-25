/* PLACE01c: rigid XYZ rotation, uniform scale, model support anchor. */
(function(root){'use strict';
function rotate(q,a){const [x,y,z]=a.map(v=>v*Math.PI/180);let [u,v,w]=q;[v,w]=[v*Math.cos(x)-w*Math.sin(x),v*Math.sin(x)+w*Math.cos(x)];[u,w]=[u*Math.cos(y)+w*Math.sin(y),-u*Math.sin(y)+w*Math.cos(y)];[u,v]=[u*Math.cos(z)-v*Math.sin(z),u*Math.sin(z)+v*Math.cos(z)];return [u,v,w];}
function plan(parts,point,angles,scale,mode,sample){
 if(!Array.isArray(parts)||!parts.length||!point?.every(Number.isFinite)||point.length!==3||angles?.length!==3||!angles.every(Number.isFinite)||!Number.isFinite(scale)||scale<.1||scale>3)return null;
 const points=parts.flatMap(p=>p.points||[]);if(!points.length||points.some(p=>p.length!==3||!p.every(Number.isFinite)))return null;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of points)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}
 const pivot=min.map((v,k)=>(v+max[k])/2);
 const rotated=parts.map(part=>part.points.map(q=>rotate(q.map((v,k)=>(v-pivot[k])*scale),angles)));
 let bottom=Infinity;for(const ps of rotated)for(const q of ps)bottom=Math.min(bottom,q[1]);
 const anchorY=point[1]-bottom,groundBound=mode==='ground'||mode==='air';let lift=0;
 if(groundBound){if(typeof sample!=='function')return null;for(const ps of rotated)for(const q of ps){const h=sample(q[0]+point[0],q[2]+point[2]);if(!Number.isFinite(h))return null;lift=Math.max(lift,h-(q[1]+anchorY));}}
 const result=rotated.map(ps=>ps.map(q=>[q[0]+point[0],q[1]+anchorY+lift,q[2]+point[2]]));
 return {points:result,lift,support:[point[0],point[1]+lift,point[2]]};
}
root.AstralPlace01Transform=Object.freeze({rotate,plan});
})(typeof window==='undefined'?globalThis:window);