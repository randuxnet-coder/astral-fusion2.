// SEIKKA — authored volcano, lava volume and deterministic eruption simulation 01
// Geometry and gameplay hazards are separate from visual materials. No WebGL state is owned here.
const finite=Number.isFinite;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vec=(x,y,z)=>[x,y,z];
function meshBuilder(){const vertices=[],indices=[];return{
 quad(a,b,c,d,n){const base=vertices.length/6;for(const p of [a,b,c,d])vertices.push(p[0],p[1],p[2],n[0],n[1],n[2]);indices.push(base,base+1,base+2,base,base+2,base+3);},
 tri(a,b,c,n){const base=vertices.length/6;for(const p of [a,b,c])vertices.push(p[0],p[1],p[2],n[0],n[1],n[2]);indices.push(base,base+1,base+2);},
 finish(){return Object.freeze({vertices:new Float32Array(vertices),indices:new Uint16Array(indices)});}
};}
function validHeight(fn,x,z){const y=fn(x,z);if(!finite(y))throw new TypeError("seikka-volcano-terrain-height-invalid");return y;}
function normalizePath(path){if(!Array.isArray(path)||path.length<2||!path.every(p=>p&&finite(p.x)&&finite(p.z)))throw new TypeError("seikka-lava-flow-path-invalid");const out=path.map(p=>({x:p.x,z:p.z}));for(let i=1;i<out.length;i++)if(Math.hypot(out[i].x-out[i-1].x,out[i].z-out[i-1].z)<.05)throw new RangeError("seikka-lava-flow-segment-too-short");return out;}
export function buildSeikkaVolcano({x=0,z=0,baseRadius=5,height=4.5,craterRadius=1.25,craterDepth=.8,segments=48,terrainHeight=()=>0}={}){
 if(![x,z,baseRadius,height,craterRadius,craterDepth].every(finite)||baseRadius<=1||height<=.5||craterRadius<=.25||craterRadius>=baseRadius*.7||craterDepth<=.1||craterDepth>=height*.8||!Number.isInteger(segments)||segments<16||segments>128||typeof terrainHeight!=="function")throw new RangeError("seikka-volcano-settings-invalid");
 const baseY=validHeight(terrainHeight,x,z),outer=meshBuilder(),rim=meshBuilder(),inner=meshBuilder(),rings=12;
 for(let r=0;r<rings;r++){const t0=r/rings,t1=(r+1)/rings;for(let i=0;i<segments;i++){const a0=i/segments*TAU,a1=(i+1)/segments*TAU;const point=(t,a)=>{const radius=baseRadius*(1-t)+craterRadius*t,noise=1+.025*Math.sin(a*5+1.3)*Math.sin(t*7);const px=x+Math.cos(a)*radius*noise,pz=z+Math.sin(a)*radius*noise;return vec(px,validHeight(terrainHeight,px,pz)+height*t,pz);};const p00=point(t0,a0),p01=point(t0,a1),p10=point(t1,a0),p11=point(t1,a1);outer.quad(p00,p10,p11,p01,[0,1,0]);}}
 const rimOuter=craterRadius*1.35;
 for(let i=0;i<segments;i++){const a0=i/segments*TAU,a1=(i+1)/segments*TAU;const ringPoint=(r,a,y)=>{const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;return vec(px,validHeight(terrainHeight,px,pz)+y,pz);};rim.quad(ringPoint(craterRadius,a0,height),ringPoint(rimOuter,a0,height*.91),ringPoint(rimOuter,a1,height*.91),ringPoint(craterRadius,a1,height),[0,1,0]);const p0=ringPoint(craterRadius,a0,height-craterDepth),p1=ringPoint(craterRadius,a1,height-craterDepth),p2=ringPoint(craterRadius,a1,height*.99),p3=ringPoint(craterRadius,a0,height*.99);inner.quad(p0,p1,p2,p3,[0,0,1]);}
 const ventY=baseY+height-craterDepth;
 return Object.freeze({schema:"astral.seikka.volcano.v1",center:Object.freeze({x,z,y:baseY}),baseRadius,height,craterRadius,craterDepth,vent:Object.freeze({x,z,y:ventY,radius:craterRadius*.48}),meshes:Object.freeze({cone:outer.finish(),craterRim:rim.finish(),craterInterior:inner.finish()}),blocker:Object.freeze({type:"volcano",x,z,radius:baseRadius*.78,minY:baseY,maxY:baseY+height}),hazard:Object.freeze({type:"volcanic-heat",x,z,radius:craterRadius*1.8,intensity:1})});
}
export function buildSeikkaLavaFlow({id="lava-flow-01",path,width=1.2,depth=.7,terrainHeight=()=>0,segmentsPerLeg=3}={}){
 const points=normalizePath(path);if(typeof id!=="string"||!id.trim()||!finite(width)||width<.2||width>12||!finite(depth)||depth<.1||depth>8||!Number.isInteger(segmentsPerLeg)||segmentsPerLeg<1||segmentsPerLeg>12||typeof terrainHeight!=="function")throw new RangeError("seikka-lava-flow-settings-invalid");
 const surface=meshBuilder(),crust=meshBuilder(),hazards=[],blockers=[],expanded=[];
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;for(let s=0;s<segmentsPerLeg;s++){const t0=s/segmentsPerLeg,t1=(s+1)/segmentsPerLeg,center=(t)=>({x:a.x+dx*t,z:a.z+dz*t}),p0=center(t0),p1=center(t1),w0=width*(1+.08*Math.sin((i*segmentsPerLeg+s)*1.7)),w1=width*(1+.08*Math.sin((i*segmentsPerLeg+s+1)*1.7));const corners=(p,w)=>[{x:p.x+nx*w/2,z:p.z+nz*w/2},{x:p.x-nx*w/2,z:p.z-nz*w/2}];const c0=corners(p0,w0),c1=corners(p1,w1);const top=(p)=>validHeight(terrainHeight,p.x,p.z)+.08;const y00=top(c0[0]),y01=top(c0[1]),y10=top(c1[0]),y11=top(c1[1]);surface.quad(vec(c0[0].x,y00,c0[0].z),vec(c1[0].x,y10,c1[0].z),vec(c1[1].x,y11,c1[1].z),vec(c0[1].x,y01,c0[1].z),[0,1,0]);const low=(p,y)=>vec(p.x,y-depth,p.z);crust.quad(vec(c0[0].x,y00,c0[0].z),vec(c0[1].x,y01,c0[1].z),low(c0[1],y01),low(c0[0],y00),[-1,0,0]);crust.quad(vec(c1[1].x,y11,c1[1].z),vec(c1[0].x,y10,c1[0].z),low(c1[0],y10),low(c1[1],y11),[1,0,0]);const cx=(p0.x+p1.x)/2,cz=(p0.z+p1.z)/2;hazards.push(Object.freeze({x:cx,z:cz,radius:width*.72,depth,intensity:1,temperatureBand:"extreme"}));blockers.push(Object.freeze({type:"lava-volume",minX:Math.min(c0[0].x,c0[1].x,c1[0].x,c1[1].x),maxX:Math.max(c0[0].x,c0[1].x,c1[0].x,c1[1].x),minZ:Math.min(c0[0].z,c0[1].z,c1[0].z,c1[1].z),maxZ:Math.max(c0[0].z,c0[1].z,c1[0].z,c1[1].z),minY:Math.min(y00,y01,y10,y11)-depth,maxY:Math.max(y00,y01,y10,y11)}));expanded.push(Object.freeze({from:Object.freeze(p0),to:Object.freeze(p1),width:w0+(w1-w0)/2}));}}
 return Object.freeze({schema:"astral.seikka.lava-flow.v1",id,path:Object.freeze(points.map(Object.freeze)),width,depth,surface:surface.finish(),crust:crust.finish(),hazards:Object.freeze(hazards),blockers:Object.freeze(blockers),segments:Object.freeze(expanded),walkable:false});
}
function rng(seed){let state=(seed>>>0)||0x6d2b79f5;return()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export function createSeikkaEruption({seed=1,vent={x:0,y:4,z:0},warningMs=4000,pressureMs=2500,blastMs=1800,flowMs=9000,coolMs=12000,projectileCount=12,blastRadius=4,flowPath=[],flowWidth=1.4,flowDepth=.8,terrainHeight=()=>0}={}){
 if(!Number.isInteger(seed)||!vent||![vent.x,vent.y,vent.z,warningMs,pressureMs,blastMs,flowMs,coolMs,blastRadius,flowWidth,flowDepth].every(finite)||[warningMs,pressureMs,blastMs,flowMs,coolMs].some(v=>v<=0)||!Number.isInteger(projectileCount)||projectileCount<0||projectileCount>64||blastRadius<=0||flowWidth<=0||flowDepth<=0)throw new RangeError("seikka-eruption-settings-invalid");
 const random=rng(seed),projectiles=Array.from({length:projectileCount},(_,i)=>{const angle=random()*TAU,speed=2+random()*5,vertical=3+random()*5;return Object.freeze({id:"ejecta-"+(i+1),velocity:Object.freeze({x:Math.cos(angle)*speed,y:vertical,z:Math.sin(angle)*speed}),radius:.08+random()*.16});});
 const flow=flowPath.length>=2?buildSeikkaLavaFlow({id:"eruption-flow-"+seed,path:flowPath,width:flowWidth,depth:flowDepth,terrainHeight}):null;
 return Object.freeze({schema:"astral.seikka.eruption.v1",seed,vent:Object.freeze({...vent}),durations:Object.freeze({warningMs,pressureMs,blastMs,flowMs,coolMs}),totalMs:warningMs+pressureMs+blastMs+flowMs+coolMs,projectiles:Object.freeze(projectiles),blastRadius,flow});
}
export function sampleSeikkaEruption(event,elapsedMs){
 if(!event||event.schema!=="astral.seikka.eruption.v1"||!finite(elapsedMs)||elapsedMs<0)throw new TypeError("seikka-eruption-sample-invalid");
 const d=event.durations,t=elapsedMs;let phase,progress,flowProgress=0;
 if(t<d.warningMs){phase="warning";progress=t/d.warningMs;}
 else if(t<d.warningMs+d.pressureMs){phase="pressure";progress=(t-d.warningMs)/d.pressureMs;}
 else if(t<d.warningMs+d.pressureMs+d.blastMs){phase="blast";progress=(t-d.warningMs-d.pressureMs)/d.blastMs;}
 else if(t<d.warningMs+d.pressureMs+d.blastMs+d.flowMs){phase="flow";flowProgress=(t-d.warningMs-d.pressureMs-d.blastMs)/d.flowMs;progress=flowProgress;}
 else if(t<event.totalMs){phase="cooling";progress=(t-d.warningMs-d.pressureMs-d.blastMs-d.flowMs)/d.coolMs;flowProgress=1;}
 else{phase="dormant";progress=1;flowProgress=1;}
 const elapsedAfterBlast=Math.max(0,t-d.warningMs-d.pressureMs-d.blastMs),projectiles=event.projectiles.map(p=>{const time=Math.min(elapsedAfterBlast/1000,(d.blastMs+d.flowMs+d.coolMs)/1000);return Object.freeze({id:p.id,x:event.vent.x+p.velocity.x*time,y:event.vent.y+p.velocity.y*time-4.9*time*time,z:event.vent.z+p.velocity.z*time,radius:p.radius,active:phase==="blast"||phase==="flow"});});
 return Object.freeze({phase,progress:clamp(progress,0,1),flowProgress:clamp(flowProgress,0,1),heatRadius:phase==="blast"?event.blastRadius*(.65+.35*progress):phase==="flow"?event.blastRadius*.35:phase==="warning"||phase==="pressure"?event.blastRadius*.5:phase==="cooling"?event.blastRadius*(1-progress)*.35:0,flowActive:phase==="flow"||phase==="cooling"||phase==="dormant",projectiles:Object.freeze(projectiles),visualEffects:Object.freeze({smoke:phase==="pressure"||phase==="blast"||phase==="flow",ash:phase!=="dormant"&&phase!=="warning",glow:phase==="blast"||phase==="flow"||phase==="cooling"})});
}
