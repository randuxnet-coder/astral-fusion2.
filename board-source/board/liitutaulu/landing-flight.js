/* Add the landing phase to the D06a flight evaluator. */
(()=>{'use strict';
const flight=window.AstralDragonFlight,{smooth}=flight;
const ground=-.4;
function drop(t){return -.335*smooth(9.5,11.65,t);}
function frame(t,trim){
 const f=flight.frame(t,trim),dy=drop(t);
 return {pos:f.pos.map((n,i)=>n+(i===1?dy:0)),world:p=>{const q=f.world(p);q[1]+=dy;return q;}};
}
function legs(t){
 const fold=1-smooth(7,9.35,t);
 return flight.legs(t).map(([joint,angle])=>[joint,angle*fold]);
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a),unit=a=>mul(a,1/norm(a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Carry each rigid bone from its original endpoints into the solved pose.
function align(part,start,end){
 const origin=part.points[0],a=unit(sub(part.points[1],origin)),b=unit(sub(end,start));
 const axis=cross(a,b),cos=dot(a,b);
 part.points=part.points.map(q=>{
  const v=sub(q,origin),turn=cross(axis,v);
  return add(start,add(v,add(turn,mul(cross(axis,turn),1/(1+cos)))));
 });
}
function plant(parts,t){
 if(t<9.5)return;
 const height=frame(t).pos[1];
 for(const leg of ['foreL','foreR','hindL','hindR']){
  const find=name=>parts.find(p=>p.sourceId.endsWith('-'+leg+name));
  const upper=find('upper'),lower=find('lower'),paw=find('foot');
  const toes=[paw,find('toe-1'),find('toe0'),find('toe1')].filter(Boolean);
  if(!upper||!lower||!paw)continue;
  const sole=Math.min(...toes.flatMap(p=>p.points.map(q=>q[1])));
  const lift=ground-height-sole;if(lift<=0)continue;
  const hip=upper.points[0],knee=lower.points[0],ankle=paw.points[0];
  const target=add(ankle,[0,lift,0]),u=unit(sub(target,hip));
  const d=norm(sub(target,hip)),a=norm(sub(knee,hip)),b=norm(sub(ankle,knee));
  const along=(a*a-b*b+d*d)/(2*d),across=Math.sqrt(Math.max(0,a*a-along*along));
  const bend=sub(sub(knee,hip),mul(u,dot(sub(knee,hip),u)));
  if(norm(bend)<1e-8)continue;
  const joint=add(hip,add(mul(u,along),mul(unit(bend),across)));
  align(upper,hip,joint);align(lower,joint,target);
  for(const part of toes)part.points=part.points.map(q=>add(q,[0,lift,0]));
 }
}
window.AstralDragonFlight=Object.freeze({...flight,frame,legs,plant});
})();
