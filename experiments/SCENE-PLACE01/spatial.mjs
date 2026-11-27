export function spatialIndex(cell=1){
 if(!Number.isFinite(cell)||cell<=0)throw Error('invalid cell');
 const buckets=new Map(),ids=new Set();
 function keys(p,r){
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(r)||r<=0)throw Error('invalid bounds');
  const out=[];
  for(let x=Math.floor((p[0]-r)/cell);x<=Math.floor((p[0]+r)/cell);x++)
   for(let z=Math.floor((p[2]-r)/cell);z<=Math.floor((p[2]+r)/cell);z++)out.push(x+':'+z);
  return out;
 }
 function free(p,r){return keys(p,r).every(k=>(buckets.get(k)||[]).every(a=>Math.hypot(a.p[0]-p[0],a.p[2]-p[2])>=a.r+r));}
 return {free,add(id,p,r){if(ids.has(id)||!free(p,r))return false;const a={p:p.slice(),r};for(const k of keys(p,r)){if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(a);}ids.add(id);return true;}};
}
