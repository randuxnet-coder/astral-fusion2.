/* Astral PUZZLE-03 removable honeycomb support, detached STL. */
(function(root){
'use strict';
const finite=n=>Number.isFinite(n)&&Math.abs(n)<1e9;
const val=(v,label,min,max)=>{const n=Number(v);if(!finite(n)||n<min||n>max)throw Error(label+' ei kelpaa');return n;};
function generate(part,options){
 if(!part||part.complete!==true||!Array.isArray(part.meshes)||!part.meshes.length)throw Error('Vain kokonaista 3D-osaa voi tukea');
 if(part.supportOnly)throw Error('Tukiverkolle ei luoda uusia tukia');
 const scale=val(options.mmPerWorldUnit,'Mittakaava',0.00001,1e7);
 const R=val(options.cellRadiusMm||3,'Kennon säde',2.5,20);
 const thick=val(options.wallMm||0.8,'Tukiseinämä',0.45,2.5);
 const release=val(options.gapMm??0.3,'Irrotusvälys',0.12,1.5);
 const spacing=val(options.spacingMm||0.65,'Kennojen väli',0.3,3);
 const limit=Math.round(val(options.maxCells||250,'Tukikennojen enimmäismäärä',20,400));
 if(thick>R*.35)throw Error('Seinämä on liian leveä kennolle');
 const tri=[],boundMin=[Infinity,Infinity,Infinity],boundMax=[-Infinity,-Infinity,-Infinity];
 let total=0;
 for(const mesh of part.meshes){
  const a=mesh.positions;
  if(!a||a.length%9!==0)throw Error('Kappaleen kolmioverkko on virheellinen');
  total+=a.length/9;if(total>12000)throw Error('Tukityökalun 12 000 kolmion raja ylittyi');
  for(let i=0;i<a.length;i+=9){
   const p=[],mm=[];
   for(let j=0;j<9;j+=3){
    const x=Number(a[i+j])*scale,y=Number(a[i+j+1])*scale,z=Number(a[i+j+2])*scale;
    if(![x,y,z].every(finite))throw Error('Kolmiossa virheellinen koordinaatti');
    p.push([x,y,z]);
    for(let k=0;k<3;k++){const v=p.at(-1)[k];boundMin[k]=Math.min(v,boundMin[k]);boundMax[k]=Math.max(v,boundMax[k]);}
   }
   const [p0,p1,p2]=p,den=(p1[1]-p2[1])*(p0[0]-p2[0])+(p2[0]-p1[0])*(p0[1]-p2[1]);
   if(Math.abs(den)<1e-10)continue;
   tri.push({a:p0,b:p1,c:p2,den,minX:Math.min(p0[0],p1[0],p2[0])-1e-5,maxX:Math.max(p0[0],p1[0],p2[0])+1e-5,
    minY:Math.min(p0[1],p1[1],p2[1])-1e-5,maxY:Math.max(p0[1],p1[1],p2[1])+1e-5});
  }
 }
 if(!tri.length||!boundMin.every(finite))throw Error('Kappaleessa ei ole tukikelpoista pintaa');
 const bed=boundMin[2],stepX=1.5*R+spacing,stepY=Math.sqrt(3)*R+spacing;
 const nx=Math.ceil((boundMax[0]-boundMin[0])/stepX)+1,ny=Math.ceil((boundMax[1]-boundMin[1])/stepY)+1;
 if(nx*ny>3200)throw Error('Kappaleen tulostusala liian suuri; kasvata kennokokoa');
 function underside(x,y){
  let z=Infinity;
  for(const t of tri){
   if(x<t.minX||x>t.maxX||y<t.minY||y>t.maxY)continue;
   const u=((t.b[1]-t.c[1])*(x-t.c[0])+(t.c[0]-t.b[0])*(y-t.c[1]))/t.den;
   const v=((t.c[1]-t.a[1])*(x-t.c[0])+(t.a[0]-t.c[0])*(y-t.c[1]))/t.den;
   if(u<-.00003||v<-.00003||u+v>1.00003)continue;
   const q=u*t.a[2]+v*t.b[2]+(1-u-v)*t.c[2];
   if(q<z)z=q;
  }return z;
 }
 const out=[],columns=[];
 function vert(x,y,z){return [x/scale,y/scale,z/scale];}
 function face(a,b,c){out.push(...a,...b,...c);}
 for(let ix=0;ix<nx;ix++)for(let iy=0;iy<ny;iy++){
  const x=boundMin[0]+R+ix*stepX;
  const y=boundMin[1]+R+iy*stepY+(ix%2)*stepY/2;
  if(x+R>boundMax[0]+1e-7||y+R>boundMax[1]+1e-7)continue;
  const samples=[[x,y]],theta=[];
  for(let j=0;j<6;j++){const a=j*Math.PI/3;theta.push(a);samples.push([x+R*Math.cos(a),y+R*Math.sin(a)]);}
  const hits=samples.map(p=>underside(p[0],p[1]));
  if(!Number.isFinite(hits[0])||hits.filter(Number.isFinite).length<3)continue; // Keep support center inside the part footprint; skip empty through-holes.
  const top=Math.min(...hits.filter(Number.isFinite))-release,ht=top-bed;
  if(ht<.45)continue;
  if(columns.length>=limit)throw Error('Tukikennoja yli '+limit+'. Suurenna kennokokoa tai osittele osa.');
  const outer0=[],outer1=[],inner0=[],inner1=[];
  for(let j=0;j<6;j++){const a=theta[j],c=Math.cos(a),s=Math.sin(a);
   outer0.push(vert(x+R*c,y+R*s,bed));outer1.push(vert(x+R*c,y+R*s,top));
   inner0.push(vert(x+(R-thick)*c,y+(R-thick)*s,bed));
   inner1.push(vert(x+(R-thick)*c,y+(R-thick)*s,top));
  }
  for(let j=0;j<6;j++){const k=(j+1)%6;
   face(outer0[j],outer0[k],outer1[k]);face(outer0[j],outer1[k],outer1[j]);
   face(inner0[j],inner1[k],inner0[k]);face(inner0[j],inner1[j],inner1[k]);
   face(outer1[j],outer1[k],inner1[k]);face(outer1[j],inner1[k],inner1[j]);
   face(outer0[j],inner0[k],outer0[k]);face(outer0[j],inner0[j],inner0[k]);
  }
  columns.push({x,y,heightMm:ht});
 }
 if(columns.length<1)throw Error('Tästä tulostusasennosta ei löytynyt tarvittavia ulkoisia tukikohtia. Käytä viipalointiohjelman tukianalyysiä.');
 return {positions:new Float32Array(out),triangles:out.length/9,columnCount:columns.length,
  bedZmm:bed,mmPerWorldUnit:scale,cellRadiusMm:R,wallMm:thick,releaseGapMm:release,spacingMm:spacing,
  sourcePartKey:part.key,sourceName:part.label,sourceMode:'vertical-z-ray-first-underside',
  supportOnly:true,printOrientation:'Z-up',coordsSameAsPart:true};
}
const api=Object.freeze({generate});if(typeof module==='object'&&module.exports)module.exports=api;
root.AstralHoneycombV1=api;
})(typeof window!=='undefined'?window:globalThis);
