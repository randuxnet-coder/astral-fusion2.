(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function feet(parts,id){return parts.filter(p=>p.sourceId?.endsWith('-'+id+'foot')||new RegExp('-'+id+'toe-?\\d$').test(p.sourceId||'')).flatMap(p=>p.points);}
function clearance(points,shift,terrain){if(!points.length||typeof terrain?.world!=='function'||typeof terrain?.sample!=='function')return null;let c=Infinity;for(const q of points){const v=terrain.world(q.map((x,k)=>x+shift[k])),y=terrain.sample(v[0],v[2]);if(!Number.isFinite(y))return null;c=Math.min(c,v[1]-y);}return Number.isFinite(c)?c:null;}
function correction(points,shift,lift,size,terrain){const c=clearance(points,shift,terrain);if(c===null||Math.abs(c-lift)>size*.24)return 0;return clamp(lift-c,-size*.12,size*.12);}
function targetY(hip,knee,ankle,target){const a=Math.hypot(...knee.map((v,i)=>v-hip[i])),b=Math.hypot(...ankle.map((v,i)=>v-knee[i])),h=Math.hypot(target[0]-hip[0],target[2]-hip[2]),max=a+b-1e-7,min=Math.abs(a-b)+1e-7;if(!(max>h))return target.slice();const down=Math.sqrt(Math.max(0,max*max-h*h)),up=Math.sqrt(Math.max(0,min*min-h*h));return [target[0],hip[1]-clamp(hip[1]-target[1],up,down),target[2]];}
root.AstralTerrainFeet01d2=Object.freeze({feet,clearance,correction,targetY});
})(typeof window==='undefined'?globalThis:window);