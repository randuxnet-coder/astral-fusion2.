// SHARK-TERRAIN02: photo-inspired, dry, approximate XYZ site. Y is height.
// Coordinates and scale are artistic, not surveyed; red point is a visual reference only.
(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ridge=(x,z)=>.70*Math.exp(-(((z+1.95)/2.1)**2))*(.82+.18*Math.cos(.75*x));
const pathZ=x=>2.8+.32*Math.sin(.62*x);
const pathDistance=(x,z)=>Math.abs(z-pathZ(x));
const elevation=(x,z)=>{
 const raw=-.57+ridge(x,z)+.19*Math.exp(-((x-2.3)**2+(z+.2)**2)/1.5)+.16*Math.exp(-((x+3.3)**2+(z+1.1)**2)/1.2)+.045*Math.sin(x*2.4)*Math.cos(z*2.3);
 const w=clamp((pathDistance(x,z)-.42)/.48,0,1);
 return +clamp(-.54+(raw+.54)*w,-.98,1.35).toFixed(5);
};
function color(x,z,h){
 const n=.027*Math.sin(x*12.8+z*9.3);
 if(pathDistance(x,z)<.40)return [.37+n,.36+n,.35+n];
 if(pathDistance(x,z)<.58)return [.49+n,.43+n,.36+n];
 if(z>pathZ(x)+.58)return [.22+n,.31+n,.20+n];
 if(h>-.10)return [.40+n,.36+n,.29+n];
 return [.28+n,.34+n,.21+n];
}
const benchmark=[2.35,.10]; // x,z; height sampled from native mesh
function parts(geom,fit,sample,plane=1){
 if(typeof geom!=='function'||typeof fit!=='function'||typeof sample!=='function')throw Error('native tools missing');
 const out=[],g=(x,z)=>{const y=sample(x,z);if(!Number.isFinite(y))throw Error('terrain sample');return y;};
 function add(name,kind,A,B,adj,col,transform,group){
  const native=geom(kind,A,B,adj);if(!native)throw Error('native '+kind);
  const p={...native,plane,name,color:col,width:.0025,sourceId:'terrain02-'+out.length,_n3:'n3-terrain02-'+group,libraryModel:'astral-dry-site02'};
  if(transform)p.points=p.points.map(transform);
  p.skin=fit(p,'solid');if(!p.skin)throw Error('native skin '+kind);
  out.push(p);return p;
 }
 function box(name,x,y,z,w,h,d,col,group){
  let k=0;return add(name,'cube',[0,0,0],[1,1,1],.5,col,()=>{const i=k++;return [x+(i&1?w:0),y+(i&2?h:0),z+(i&4?d:0)];},group);
 }
 function rock(name,x,z,w,h,d,group,col='#6b685c'){
  const y=g(x,z);return add(name,'sphere',[-1,0,0],[1,0,0],.5,col,p=>[x+p[0]*w,y+h*.28+p[1]*h,z+p[2]*d],group);
 }
 function cylinder(name,x,y,z,h,r,col,group){
  return add(name,'cylinder',[x,y,z],[x,y+h,z],.5,col,p=>[x+(p[0]-x)*r/(h*.28),p[1],z+(p[2]-z)*r/(h*.28)],group);
 }
 function cone(name,x,y,z,h,r,col,group){
  return add(name,'cone',[x,y,z],[x,y+h,z],.5,col,p=>[x+(p[0]-x)*r/(h*.28),p[1],z+(p[2]-z)*r/(h*.28)],group);
 }
 // Two approximate residential blocks, with separate editable facade and window objects.
 for(const [b,x,z,w,d,floors] of [[1,-4.5,-4.55,4.05,.86,4],[2,.0,-4.45,4.3,.90,4]]){
  const y=Math.min(g(x,z),g(x+w,z),g(x,z+d),g(x+w,z+d))-.06,h=floors*.34;
  box('Kerrostalo '+b,x,y,z,w,h,d,'#a49d8a','block'+b);
  box('Katto '+b,x-.025,y+h,z-.025,w+.05,.075,d+.05,'#53565a','block'+b);
  for(let f=0;f<floors;f++)for(let j=0;j<7;j++){
   const wx=x+.16+j*(w-.25)/7;
   box('Ikkuna '+b+' / '+(f+1)+' / '+(j+1),wx,y+.10+f*.34,z+d+.005,.30,.16,.025,(f*7+j+b)%3===0?'#f6d49b':'#343c43','block'+b);
  }
 }
 for(const [i,x,z,w,h,d] of [[1,-2.9,.45,.65,.33,.43],[2,-2.1,.32,.43,.20,.31],[3,2.85,-.02,.67,.36,.49],[4,2.35,.10,.38,.22,.32],[5,3.4,1.1,.56,.24,.36],[6,-.8,-1.9,.52,.24,.40],[7,-3.6,-1.2,.4,.22,.32]]){
  rock('Kallio '+i,x,z,w,h,d,'rock'+i);
 }
 for(const [i,x,z,h] of [[1,-3.9,-1.75,1.8],[2,-2.25,-2.6,1.65],[3,3.8,-1.8,1.9],[4,1.5,-2.7,1.65],[5,4.1,.15,1.48]]){
  const y=g(x,z),group='tree'+i;cylinder('Runko '+i,x,y,z,h,.055,'#584334',group);
  for(let j=0;j<3;j++)cone('Havukerros '+i+' / '+(j+1),x,y+h*(.27+j*.20),z,h*.47,.39-j*.07,'#314d36',group);
 }
 for(const [i,x,z] of [[1,-3.1,1.7],[2,3.7,1.9],[3,-1.3,-.9],[4,.8,-2.4],[5,1.8,.8]]){
  const y=g(x,z);cylinder('Lehtipuun runko '+i,x,y,z,.95,.033,'#73685b','birch'+i);
  for(const side of [-1,1])add('Oksa '+i+' / '+side,'cylinder',[x,y+.52,z],[x+side*.24,y+.93,z+.08],.06,'#73685b',null,'birch'+i);
 }
 for(const [i,x,z] of [[1,-3.8,2.15],[2,-1.8,2.15],[3,1.4,2.45],[4,3.8,2.4]]){
  const y=g(x,z);cylinder('Valaisinpylväs '+i,x,y,z,.46,.025,'#343638','lamp'+i);
  box('Valaisin '+i,x-.035,y+.45,z-.035,.07,.09,.07,'#f9dfaa','lamp'+i);
 }
 const [x,z]=benchmark;const y=g(x,z)+.28;
 cylinder('Punainen mittausmerkkiehdokas',x,y,z,.045,.05,'#e64a35','reference');
 return out;
}
root.AstralDrySite02=Object.freeze({elevation,color,parts,benchmark:benchmark.slice(),pathZ});
})(typeof window==='undefined'?globalThis:window);
