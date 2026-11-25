/* D06c: stable XYZ-foot contact, keeping the existing flight and WebGL scene. */
(()=>{'use strict';
const previous=window.AstralDragonFlight;
if(!previous || typeof previous.frame!=='function' || typeof previous.legs!=='function')return;
const GROUND=-0.4, EPS=1e-10;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const unit=a=>{const n=norm(a);return n>EPS?mul(a,1/n):null;};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function reorient(part,start,end){
 const from=part.points[0],to=part.points[1],a=unit(sub(to,from)),b=unit(sub(end,start));
 if(!a||!b)return false;
 const c=clamp(dot(a,b),-1,1),n=cross(a,b);
 let fallback=null;
 if(c< -1+1e-8){
  fallback=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));
  if(!fallback)return false;
 }
 part.points=part.points.map(p=>{
  const v=sub(p,from);
  const r=c>1-1e-8?v:c< -1+1e-8?
    add(mul(v,-1),mul(fallback,2*dot(fallback,v))):
    add(v,add(cross(n,v),mul(cross(n,cross(n,v)),1/(1+c))));
  return add(start,r);
 });
 return true;
}
function plant(parts,t){
 if(!Array.isArray(parts)||!Number.isFinite(t)||t<9.5)return;
 const route=previous.frame(t),world=route.world;
 const axisY=world([0,1,0])[1]-world([0,0,0])[1];
 if(!Number.isFinite(axisY)||axisY<.2)return;
 for(const side of ['foreL','foreR','hindL','hindR']){
  const find=s=>parts.find(p=>typeof p.sourceId==='string'&&p.sourceId.endsWith('-'+side+s));
  const upper=find('upper'),lower=find('lower'),paw=find('foot');
  const footParts=[paw,find('toe-1'),find('toe0'),find('toe1')].filter(Boolean);
  if(!upper||!lower||!paw||[upper,lower,paw].some(p=>!Array.isArray(p.points)||p.points.length<2))continue;
  const visible=footParts.flatMap(p=>p.points);
  if(!visible.length||visible.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)))continue;
  const sole=Math.min(...visible.map(q=>world(q)[1]));
  let lift=(GROUND-sole)/axisY;
  if(!(lift>1e-8))continue;
  const hip=upper.points[0],knee=lower.points[0],ankle=paw.points[0];
  const a=norm(sub(upper.points[1],hip)),b=norm(sub(lower.points[1],knee));
  if(!(a>EPS&&b>EPS))continue;
  const target=add(ankle,[0,lift,0]),direction=sub(target,hip),d=norm(direction),u=unit(direction);
  if(!u)continue;
  const maxReach=a+b-1e-8,minReach=Math.abs(a-b)+1e-8;
  if(!(maxReach>minReach))continue;
  const bounded=clamp(d,minReach,maxReach);
  const footTarget=add(hip,mul(u,bounded));
  const along=(a*a-b*b+bounded*bounded)/(2*bounded);
  const across=Math.sqrt(Math.max(0,a*a-along*along));
  let bend=sub(sub(knee,hip),mul(u,dot(sub(knee,hip),u)));
  if(norm(bend)<1e-8){
    bend=cross(u,Math.abs(u[0])<.8?[1,0,0]:[0,0,1]);
  }
  const sideVec=unit(bend);
  if(!sideVec)continue;
  const newKnee=add(hip,add(mul(u,along),mul(sideVec,across)));
  // Build the solved parts before committing them. A failed pose cannot corrupt the frame.
  const uCopy={points:upper.points.map(p=>p.slice())};
  const lCopy={points:lower.points.map(p=>p.slice())};
  if(!reorient(uCopy,hip,newKnee)||!reorient(lCopy,newKnee,footTarget))continue;
  const delta=sub(footTarget,ankle);
  const transformed=footParts.map(p=>p.points.map(q=>add(q,delta)));
  if([uCopy.points,lCopy.points,...transformed].some(points=>points.some(q=>!q.every(Number.isFinite))))continue;
  upper.points=uCopy.points;lower.points=lCopy.points;
  footParts.forEach((p,i)=>{p.points=transformed[i]});
 }
}
window.AstralDragonFlight=Object.freeze({...previous,plant,landingGroundY:GROUND,landingVersion:'D06c'});
})();