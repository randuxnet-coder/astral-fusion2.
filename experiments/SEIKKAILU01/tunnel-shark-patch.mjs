import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const d='dist/liitutaulu/';
const patches=[
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "function span(data){",
    "b": "function adventureRoute(m,pond,sample,t){\n const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{const u=clamp(v);return u*u*(3-2*u)};\n if(!valid(m)||!pond?.visible||!pond?.water||![pond.x,pond.z,pond.rx,pond.rz].every(Number.isFinite)||typeof sample!=='function')return null;\n const ex=pond.x-pond.rx-.48,ez=pond.z,ey=sample(ex,ez);\n if(!Number.isFinite(ey)||Math.abs(ex)>4.4||Math.abs(ez)>4.4||Math.hypot(ex-m[0],ez-m[2])<1.8)return null;\n const e=[ex,ey,ez],length=Math.hypot(ex-m[0],ez-m[2]),p=u=>{const x=m[0]+(ex-m[0])*u,z=m[2]+(ez-m[2])*u,y=sample(x,z);return [x,Number.isFinite(y)?y:m[1]+(ey-m[1])*u,z]};\n const initial=.12*smooth((8.5-7.25)/2.2),u=t<=8.5?.12*smooth((t-7.25)/2.2):initial+(1-initial)*smooth((t-8.5)/7);\n const head=clamp(u+.13),excavated=Math.max(.5/length*smooth((t-4.65)/1.55),head*smooth((t-6.2)/2.3));\n const exitOpening=.165*smooth((t-14)/1.5),point=p(u),rise=smooth((t-15.5)/2.5);\n const shore=Math.max(0,t-18),hop=shore>0?.04*Math.max(0,Math.sin(shore*Math.PI*1.5)):0;\n if(shore>0){point[0]=ex-.10*Math.sin(shore*.6)**2;point[2]=ez+.16*Math.sin(shore*.6);const y=sample(point[0],point[2]);if(Number.isFinite(y))point[1]=y;}\n return {exit:e,length,point,lowestY:point[1]-.38*(1-rise)+hop,u,excavated,exitOpening,p};\n}\nconst adventure=()=>!!(window.AstralPreviewStorageUI03b?.isolated&&new URLSearchParams(location.search).get('seikkailu01')==='1');\nfunction route(t=last.seconds){return adventure()?adventureRoute(mouth(),window.AstralTerrainD14B?.sharkPond?.(),(x,z)=>window.AstralTerrainD14B?.sample?.(x,z),t):null;}\nfunction span(data){"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "if(section?.id==='rabbit-tunnel')return{start,end:start+section.duration,duration:section.duration};",
    "b": "if(section?.id==='rabbit-tunnel'){const extra=adventure()?data.sections.find(s=>s.id==='rabbit-tunnel-continue')?.duration||0:0;return{start,end:start+section.duration+extra,duration:section.duration+extra};}"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "const seconds=active?clamp(time-stage.start,0,stage.duration):0;",
    "b": "const seconds=active?clamp(time-stage.start,0,adventure()?Math.max(stage.duration,120-stage.start):stage.duration):0;"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "last={active,phase,progress,rabbit:",
    "b": "if(active&&adventure()&&seconds>=8.5)phase=seconds<15.5?'underground':seconds<18?'emerging':'shore';\n last={active,phase,progress,rabbit:"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "target[0]+=crawl*.35;",
    "b": "const path=route(t);\n if(path&&t>=8.5){const at=path.point;shift(parts,[at[0]-c[0],path.lowestY-low,at[2]-c[2]]);return{ok:true,phase:last.phase,sink:Math.max(0,at[1]-path.lowestY),travel:1,grounded:t>=18};}\n if(path){target[0]+=(path.exit[0]-m[0])*.12*crawl;target[2]+=(path.exit[2]-m[2])*.12*crawl;}else target[0]+=crawl*.35;"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "if(progress>.48){const length=.50",
    "b": "const adv=last.active?route():null;\n if(adv&&adv.excavated>0&&rad>0){const steps=12,segments=Math.max(1,Math.ceil(adv.length*adv.excavated/.20)),r=Math.max(.04,rad*.89),dx=(adv.exit[0]-m[0])/adv.length,dz=(adv.exit[2]-m[2])/adv.length;\n const P=(u,a)=>{const q=adv.p(u);return [q[0]-dz*r*Math.cos(a),q[1]-.38+r*.45+r*Math.sin(a),q[2]+dx*r*Math.cos(a)];};\n for(let j=0;j<segments;j++)for(let k=0;k<steps;k++){const u=j/segments*adv.excavated,v=(j+1)/segments*adv.excavated,a=TAU*k/steps,b=TAU*(k+1)/steps;faces.push(triangle(P(u,a),P(u,b),P(v,b),dark),triangle(P(u,a),P(v,b),P(v,a),dark));}\n if(adv.exitOpening>.001){const e=adv.exit,r2=adv.exitOpening;for(let k=0;k<N;k++){const a=TAU*k/N,b=TAU*(k+1)/N,A=ringPoint(e,r2,a),B=ringPoint(e,r2,b),C=ringPoint(e,r2,a,e[1]-.38),D=ringPoint(e,r2,b,e[1]-.38);faces.push(triangle(A,B,D,inner),triangle(A,D,C,inner));}}\n }else if(progress>.48){const length=.50"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "status,mouth,applyRabbit,polygons,render",
    "b": "status,mouth,exitHole:()=>{const a=last.active?route():null;return a&&a.exitOpening>.001?{mouth:a.exit,opening:a.exitOpening}:null;},adventureGeometry:()=>{const a=last.active?route():null;return a?{length:a.length*a.excavated,exitOpening:a.exitOpening}:null;},applyRabbit,polygons,render"
  },
  {
    "file": "terrain-d14b.js",
    "a": "function d14dHole(){",
    "b": "function d14dHole(extra=null){"
  },
  {
    "file": "terrain-d14b.js",
    "a": "const s=tunn?.status?.(),mouth=tunn?.mouth?.();",
    "b": "const s=extra?{active:true,opening:extra.opening}:tunn?.status?.(),mouth=extra?.mouth||tunn?.mouth?.();"
  },
  {
    "file": "terrain-d14b.js",
    "a": "function land(hole=null){\n const out=[];",
    "b": "function land(hole=null,exit=null){\n const holes=[hole,exit].filter(Boolean),out=[];"
  },
  {
    "file": "terrain-d14b.js",
    "a": "if(hole&&ix>=hole.ix0&&ix<hole.ix1&&iz>=hole.iz0&&iz<hole.iz1)continue;",
    "b": "if(holes.some(h=>ix>=h.ix0&&ix<h.ix1&&iz>=h.iz0&&iz<h.iz1))continue;"
  },
  {
    "file": "terrain-d14b.js",
    "a": "if(hole&&!window.AstralArchitectD14N?.section?.())out.push(...d14dHolePatch(hole));",
    "b": "if(!window.AstralArchitectD14N?.section?.())for(const h of holes)out.push(...d14dHolePatch(h));"
  },
  {
    "file": "terrain-d14b.js",
    "a": "const hole=d14dHole(),key=(hole?.key||'none')+'|section:'",
    "b": "const hole=d14dHole(),extra=window.AstralRabbitTunnelD08f?.exitHole?.(),candidate=extra?d14dHole(extra):null,exit=candidate&&(!hole||candidate.ix0>=hole.ix1||candidate.ix1<=hole.ix0||candidate.iz0>=hole.iz1||candidate.iz1<=hole.iz0)?candidate:null,key=(hole?.key||'none')+'|exit:'+(exit?.key||'none')+'|section:'"
  },
  {
    "file": "terrain-d14b.js",
    "a": "mesh=[...land(hole),...waterFaces()]",
    "b": "mesh=[...land(hole,exit),...waterFaces()]"
  },
  {
    "file": "excavation-d14e.js",
    "a": "const depth=.38*progress,length=progress>.48?.5*smooth((progress-.48)/.52):0;",
    "b": "const adv=rabbit.adventureGeometry?.(),depth=.38*progress,length=adv?adv.length:progress>.48?.5*smooth((progress-.48)/.52):0;"
  },
  {
    "file": "excavation-d14e.js",
    "a": "return{mouth:mouth.slice(),opening,depth,length,tubeRadius,progress,",
    "b": "return{mouth:mouth.slice(),opening,depth,length,tubeRadius,progress,exitOpening:adv?.exitOpening||0,"
  },
  {
    "file": "excavation-d14e.js",
    "a": "const shaft=PI*g.opening*g.opening*g.depth;",
    "b": "const shaft=PI*g.opening*g.opening*g.depth+PI*g.exitOpening*g.exitOpening*.38;"
  },
  {
    "file": "02cz-3d.js",
    "a": "function sh01Update(state){",
    "b": "function sh01Update(state,redraw=true){"
  },
  {
    "file": "02cz-3d.js",
    "a": "state.elapsed=state.motion.wave;state.jumps=state.motion.jumps;sh01Refresh();return true;",
    "b": "state.elapsed=state.motion.wave;state.jumps=state.motion.jumps;if(redraw)sh01Refresh();return true;"
  },
  {
    "file": "02cz-3d.js",
    "a": "window.AstralSharkEditorSH01=Object.freeze({",
    "b": "function adventureSharkPrepare(){if(!(window.AstralPreviewStorageUI03b?.isolated&&new URLSearchParams(location.search).get('seikkailu01')==='1'))return false;return !!(sh01?.pond&&sh01.parts.every(p=>strokes.includes(p)))||sh01Insert();}\nfunction adventureSharkSeek(t){if(!(window.AstralPreviewStorageUI03b?.isolated&&new URLSearchParams(location.search).get('seikkailu01')==='1')||!sh01?.pond||!Number.isFinite(t))return false;const M=window.AstralSharkMotionSH01F;if(sh01raf)cancelAnimationFrame(sh01raf);sh01raf=0;sh01.motion=M.create();if(t>=42){M.command(sh01.motion,'combo');M.step(sh01.motion,t-42);}return sh01Update(sh01,false);}\nwindow.AstralSharkEditorSH01=Object.freeze({adventurePrepare:adventureSharkPrepare,adventureSeek:adventureSharkSeek,"
  },
  {
    "file": "02cz-3d.js",
    "a": "window.AstralRabbitTunnelD08f?.applyRabbit?.(validEntries,d08c1Parts,globalTime);",
    "b": "window.AstralRabbitTunnelD08f?.applyRabbit?.(validEntries,d08c1Parts,globalTime);\n    window.AstralSharkEditorSH01?.adventureSeek?.(globalTime);"
  }
];
const files=new Map();for(const {file,a,b} of patches){const s=files.get(file)??fs.readFileSync(d+file,'utf8');assert.equal(s.split(a).length,2,'unique '+file+': '+a.slice(0,70));files.set(file,s.replace(a,()=>b));}for(const [file,s] of files){new vm.Script(s);fs.writeFileSync(d+file,s);}
function adventureRoute(m,pond,sample,t){
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{const u=clamp(v);return u*u*(3-2*u)};
 if(!valid(m)||!pond?.visible||!pond?.water||![pond.x,pond.z,pond.rx,pond.rz].every(Number.isFinite)||typeof sample!=='function')return null;
 const ex=pond.x-pond.rx-.48,ez=pond.z,ey=sample(ex,ez);
 if(!Number.isFinite(ey)||Math.abs(ex)>4.4||Math.abs(ez)>4.4||Math.hypot(ex-m[0],ez-m[2])<1.8)return null;
 const e=[ex,ey,ez],length=Math.hypot(ex-m[0],ez-m[2]),p=u=>{const x=m[0]+(ex-m[0])*u,z=m[2]+(ez-m[2])*u,y=sample(x,z);return [x,Number.isFinite(y)?y:m[1]+(ey-m[1])*u,z]};
 const initial=.12*smooth((8.5-7.25)/2.2),u=t<=8.5?.12*smooth((t-7.25)/2.2):initial+(1-initial)*smooth((t-8.5)/7);
 const head=clamp(u+.13),excavated=Math.max(.5/length*smooth((t-4.65)/1.55),head*smooth((t-6.2)/2.3));
 const exitOpening=.165*smooth((t-14)/1.5),point=p(u),rise=smooth((t-15.5)/2.5);
 const shore=Math.max(0,t-18),hop=shore>0?.04*Math.max(0,Math.sin(shore*Math.PI*1.5)):0;
 if(shore>0){point[0]=ex-.10*Math.sin(shore*.6)**2;point[2]=ez+.16*Math.sin(shore*.6);const y=sample(point[0],point[2]);if(Number.isFinite(y))point[1]=y;}
 return {exit:e,length,point,lowestY:point[1]-.38*(1-rise)+hop,u,excavated,exitOpening,p};
}
const p={x:3.3,z:3.22,rx:1.22,rz:.99,water:true,visible:true},m=[1.13,-.57,.3126],sample=(x,z)=>-.57+.01*Math.sin(x+z);let last=-1;for(let i=0;i<=180;i++){const a=adventureRoute(m,p,sample,i/10);assert.ok(a&&a.u>=last-1e-9&&a.point.every(Number.isFinite));if(i>=85)assert.ok(a.excavated+1e-9>=a.u);last=a.u;}const end=adventureRoute(m,p,sample,18);assert.equal(end.exitOpening,.165);assert.equal(end.u,1);assert.ok(end.exit[0]<p.x-p.rx&&Math.abs(end.lowestY-end.exit[1])<1e-9);
const w={};vm.runInNewContext(fs.readFileSync(d+'shark-motion-sh01f.js','utf8'),{window:w});const M=w.AstralSharkMotionSH01F,at=t=>{const s=M.create();if(t>=42){M.command(s,'combo');M.step(s,t-42);}return s;};assert.equal(at(41).jumps,0);assert.equal(at(45).jumps,0);assert.equal(at(47).jumps,1);assert.notEqual(at(47).jumpAge,null);assert.equal(at(60).jumpAge,null);assert.equal(at(60).jumps,1);assert.equal(JSON.stringify(at(47)),JSON.stringify(at(47)));assert.equal(at(41).jumps,0);
console.log('SEIKKAILU01_TUNNEL_SHARK_FIXTURES '+JSON.stringify({routeSamples:181,sharkClockChecks:8,fullBrowser:false,phone:false,completeAdventure:false}));
