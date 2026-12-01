// RIG01c5a: exact native vertex candidates, using existing B13b screen projection and radius.
export function pivotCandidates(part,screenDistance,event,radius){
 if(!part?.jointRig||!Array.isArray(part.points)||part.points.length>12000||!Number.isFinite(radius)||!event||![event.clientX,event.clientY].every(Number.isFinite))return [];
 const hits=[];
 for(let i=0;i<part.points.length;i++){
  const q=part.points[i];if(!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite))continue;
  const s=screenDistance(q,event);if(!s||!Number.isFinite(s.dist)||!Number.isFinite(s.depth)||s.dist<0||s.dist>radius)continue;
  hits.push({index:i,point:q.slice(),distance:s.dist,depth:s.depth});
 }
 return hits.sort((a,b)=>a.distance-b.distance||b.depth-a.depth||a.index-b.index).slice(0,5);
}
