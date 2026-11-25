/* QA02-SHARK01: native XYZ shark geometry and articulated swim pose. */
(function(root){'use strict';
const MODEL='astral-shark-sh01',TAU=2*Math.PI;
const L=[.22,.21,.20,.18,.16,.13,.10],R=[.102,.137,.125,.100,.075,.047,.028],A=[0,.025,.052,.083,.13,.19,.29];
const X=[.60];for(const l of L)X.push(X.at(-1)-l);
const tr=(en,fi,eng)=>en?eng:fi;
const clone=p=>p.map(q=>q.slice());
function chain(t,manual){let angle=0;const out=[];let x=X[0],z=0;
for(let i=0;i<L.length;i++){angle+=manual?Number(manual[i]||0)*Math.PI/180:A[i]*Math.sin(TAU*t*1.45-i*.76);out.push({x,z,angle});x-=L[i]*Math.cos(angle);z-=L[i]*Math.sin(angle);}
return out;}
function deform(q,i,frames){const f=frames[i],dx=q[0]-X[i];return [f.x+dx*Math.cos(f.angle)-q[2]*Math.sin(f.angle),q[1],f.z+dx*Math.sin(f.angle)+q[2]*Math.cos(f.angle)];}
function motion(t,pond){const a=t*.85, start=4.0,dur=1.4,u=Math.max(0,Math.min(1,(t-start)/dur)),jump=t>start&&t<start+dur, h=jump?4*u*(1-u)*pond.radius*.68:0, pitch=jump?.65*(1-2*u):0;
return {center:[pond.x+Math.cos(a)*pond.radius*.52,pond.y-pond.radius*.11+h,pond.z+Math.sin(a)*pond.radius*.52],yaw:a+Math.PI/2,pitch,jump};}
function transform(q,m,scale=1){const x=q[0]*scale,y=q[1]*scale,z=q[2]*scale,c=Math.cos(m.pitch||0),s=Math.sin(m.pitch||0),xp=x*c-y*s,yp=x*s+y*c;return [m.center[0]+xp*Math.cos(m.yaw)-z*Math.sin(m.yaw),m.center[1]+yp,m.center[2]+xp*Math.sin(m.yaw)+z*Math.cos(m.yaw)];}
function create(en,geom,skin,id){if(typeof geom!=='function'||typeof skin!=='function')throw Error('Native geometry not ready');const parts=[],group='n3-'+id;
function part(g,i,name,color){const p={...g,plane:1,points:clone(g.points),color,width:.0025,name,sourceId:id+'-'+parts.length,libraryModel:MODEL,_n3:group,sharkSegment:i};p.skin=skin(p,'solid');parts.push(p);return p;}
for(let i=0;i<7;i++){let a=X[i],b=X[i+1],rad=R[i],center=(a+b)/2;const g=geom('sphere',[b-.025,0,0],[a+.025,0,0],rad*2);if(!g)throw Error('Native sphere failed');g.points=g.points.map(q=>[q[0],q[1]*.83,q[2]]);part(g,i,tr(en,'Hai · ruoto '+(i+1),'Shark · spine '+(i+1)),'#62869a');}
function fin(i,name,pts,color='#496e84'){const g={points:pts,edges:[[0,1],[1,2],[2,0]],plane:1,shape:'triangle'};part(g,i,name,color);}
fin(2,tr(en,'Selkäevä','Dorsal fin'),[[.17,.087,0],[-.04,.34,0],[-.19,.074,0]]);
for(const side of [-1,1])fin(2,tr(en,side===1?'Oikea rintaevä':'Vasen rintaevä',side===1?'Right pectoral fin':'Left pectoral fin'),[[.20,-.03,.083*side],[-.07,-.14,.30*side],[-.16,-.04,.06*side]]);
fin(6,tr(en,'Pyrstön yläevä','Upper tail lobe'),[[-.49,0,0],[-.76,.24,0],[-.64,.015,0]]);
fin(6,tr(en,'Pyrstön alaevä','Lower tail lobe'),[[-.49,0,0],[-.73,-.18,0],[-.64,.015,0]]);
for(const side of [-1,1]){const g=geom('sphere',[.43,.025,.064*side],[.455,.025,.064*side],.033);if(g)part(g,0,tr(en,'Silmä','Eye'),'#17232d');}
return parts;}
root.AstralSharkSH01=Object.freeze({MODEL,L,R,X,A,chain,deform,motion,transform,create});
})(typeof window==='undefined'?globalThis:window);