/* QA02-SHARK01c: pond-relative path, one leap per playback. */
(function(root){'use strict';
function valid(p){return p&&[p.x,p.y,p.z,p.rx,p.rz].every(Number.isFinite)&&p.rx>=.3&&p.rz>=.3&&p.water===true&&p.visible===true;}
function layout(p,extent=1){if(!valid(p))return null;const r=Math.min(p.rx,p.rz),orbit=.55*r,scale=Math.min(.26*r,.26*r/Math.max(.8,extent));return {x:p.x,y:p.y,z:p.z,rx:p.rx,rz:p.rz,r,orbit,scale};}
function pose(t,b){t=Math.max(0,t);const a=t*.85, u=Math.max(0,Math.min(1,(t-4)/1.4)),jump=t>4&&t<5.4,h=jump?4*u*(1-u)*b.r*.46:0;return {center:[b.x+Math.cos(a)*b.orbit,b.y-b.r*.06+h,b.z+Math.sin(a)*b.orbit],yaw:a+Math.PI/2,pitch:jump?.68*(1-2*u):0,jump};}
root.AstralSharkPondSH01C=Object.freeze({valid,layout,pose});
})(typeof window==='undefined'?globalThis:window);