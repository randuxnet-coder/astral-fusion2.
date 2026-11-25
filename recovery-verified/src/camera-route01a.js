(function(root){'use strict';
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function delta(yaw,pitch,ratio){if(![yaw,pitch,ratio].every(Number.isFinite)||ratio<=0)return null;const d=clamp(Math.log(ratio)*1.6,-.22,.22),c=Math.cos(pitch);return [Math.sin(yaw)*c*d,-Math.sin(pitch)*d,-Math.cos(yaw)*c*d];}
function turn(yaw,pitch,dx,dy){return [Math.atan2(Math.sin(yaw+dx*.009),Math.cos(yaw+dx*.009)),clamp(pitch+dy*.008,-1.35,1.35)];}
function clearance(points,sample,d=[0,0,0]){let low=Infinity;for(const p of points){if(!valid(p))return null;const h=sample(p[0]+d[0],p[2]+d[2]);if(!Number.isFinite(h))return null;low=Math.min(low,p[1]+d[1]-h);}return Number.isFinite(low)?low:null;}
function constrain(points,d,sample){if(!valid(d))return null;const current=clearance(points,sample),limit=current===null?-.002:Math.min(-.002,current-.000001);const n=Math.max(1,Math.ceil(Math.hypot(...d)/.04));for(let i=1;i<=n;i++){const c=clearance(points,sample,d.map(v=>v*i/n));if(c===null||c<limit)return null;}return d;}
root.AstralCameraRoute01a=Object.freeze({delta,turn,clearance,constrain});
})(typeof window==='undefined'?globalThis:window);