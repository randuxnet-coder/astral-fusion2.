(function(root){'use strict';
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),LIMIT=512;
function begin(owner,point,mode){return owner&&valid(point)&&['fixed','terrain'].includes(mode)?{version:1,owner,mode,points:[point.slice()]}:null;}
function append(r,p,force=false){if(!r||!valid(p))return false;const d=dist(r.points.at(-1),p);if(d<1e-8||(!force&&d<.025))return true;if(r.points.length>=LIMIT)return false;r.points.push(p.slice());return true;}
function length(r){return (r?.points||[]).reduce((n,p,i,a)=>i?n+dist(a[i-1],p):0,0);}
function clearance(points,sample,dx=0,dz=0){let low=Infinity;for(const p of points){const h=sample(p[0]+dx,p[2]+dz);if(!Number.isFinite(h))return null;low=Math.min(low,p[1]-h);}return Number.isFinite(low)?low:null;}
function displacement(points,dx,dz,mode,offset,sample){if(![dx,dz,offset].every(Number.isFinite))return null;if(mode==='fixed')return [dx,0,dz];const c=clearance(points,sample,dx,dz);return c===null?null:[dx,offset-c,dz];}
function ribbons(r){const out=[],c=[1,.76,.22];for(let i=1;i<(r?.points.length||0);i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[2]-a[2],n=Math.hypot(dx,dz);if(n<1e-8)continue;const x=-dz/n*.016,z=dx/n*.016,p=[a[0]+x,a[1]+.012,a[2]+z],q=[a[0]-x,a[1]+.012,a[2]-z],t=[b[0]-x,b[1]+.012,b[2]-z],s=[b[0]+x,b[1]+.012,b[2]+z];out.push({v:[p,q,t],c},{v:[p,t,s],c});}return out;}
root.AstralPath01=Object.freeze({begin,append,length,clearance,displacement,ribbons,LIMIT});
})(typeof window==='undefined'?globalThis:window);