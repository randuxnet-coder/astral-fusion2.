/* Astral B13C10: safe 2D/3D magnetic anchor movement.
   A and B deform the path smoothly; K translates the entire object.
   The 3D camera-normal depth is preserved by tangent-plane inversion. */
(()=>{'use strict';
 const xyz=window.AstralMagnetXYZB13C7;
 const roles=['start','middle','end'];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function weight(role,t){
  if(role==='middle')return 1;
  if(role==='start')return (1-t)*(1-t);
  if(role==='end')return t*t;
  return 0;
 }
 function arcLengths(points){
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+dist(points[i],points[i-1]));
  const total=cum.at(-1);
  return cum.map((v,i)=>total>.000001?v/total:i/Math.max(1,points.length-1));
 }
 function deform3D(points,role,delta){
  if(!roles.includes(role)||!Array.isArray(points)||!points.length||
     !Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite))return null;
  if(!points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return null;
  const t=arcLengths(points);
  const dot=points.length===2&&Math.hypot(...points[1].map((v,i)=>v-points[0][i]))<.009;
  return points.map((p,i)=>p.map((v,k)=>+(v+delta[k]*(dot?1:weight(role,t[i]))).toFixed(7)));
 }
 function deform2D(segments,role,dx,dy){
  if(!roles.includes(role)||!Array.isArray(segments)||!segments.length||
     !Number.isFinite(dx)||!Number.isFinite(dy))return null;
  if(!segments.every(s=>Array.isArray(s)&&s.length===5&&s.every(Number.isFinite)))return null;
  const nodes=[[segments[0][0],segments[0][1]],...segments.map(s=>[s[2],s[3]])];
  const t=arcLengths(nodes);
  const dot=nodes.length===2&&Math.hypot(nodes[1][0]-nodes[0][0],nodes[1][1]-nodes[0][1])<.6;
  const moved=nodes.map((p,i)=>[
   +clamp(p[0]+dx*(dot?1:weight(role,t[i])),0,480).toFixed(4),
   +clamp(p[1]+dy*(dot?1:weight(role,t[i])),0,210).toFixed(4)
  ]);
  return segments.map((s,i)=>[...moved[i],...moved[i+1],s[4]]);
 }
 function worldDelta(origin,dx,dy,project,yaw,pitch){
  if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite)||
    ![dx,dy,yaw,pitch].every(Number.isFinite)||typeof project!=='function')return null;
  const basis=window.AstralXYZBridgeB13C8?.basisFromAngles(yaw,pitch);
  if(!basis)return null;
  const right=basis.right,up=basis.up,h=.02,step=(p,dir)=>p.map((v,i)=>v+h*dir[i]);
  const o=project(origin),r=project(step(origin,right)),u=project(step(origin,up));
  if(![o,r,u].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
  const a=(r.x-o.x)/h,b=(u.x-o.x)/h,c=(r.y-o.y)/h,d=(u.y-o.y)/h,det=a*d-b*c;
  if(Math.abs(det)<1e-6)return null;
  const scaleX=(dx*d-dy*b)/det,scaleY=(dy*a-dx*c)/det;
  const bound=Math.hypot(scaleX,scaleY);
  if(!Number.isFinite(bound))return null;
  const limiter=bound>2.2?2.2/bound:1;
  return right.map((v,i)=>+(limiter*(v*scaleX+up[i]*scaleY)).toFixed(7));
 }
 window.AstralAnchorDragB13C10=Object.freeze({
  deform2D,deform3D,worldDelta,arcLengths,roles:Object.freeze(roles.slice())
 });
})();
