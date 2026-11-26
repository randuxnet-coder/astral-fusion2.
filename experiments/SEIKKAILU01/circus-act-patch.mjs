import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const d='dist/liitutaulu/';const patches=[
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "function adventureRoute(m,pond,sample,t){",
    "b": "function circusReturn(t,shore,stage,sample){\n const points=[shore,[shore[0]-.55,shore[1],shore[2]-.50],[.25,shore[1],1.65],stage];\n const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[2]-points[i][2])),total=lengths.reduce((a,b)=>a+b,0),u=Math.max(0,Math.min(1,(t-60)/8)),distance=total*u*u*(3-2*u);\n let idx=0,left=distance;while(idx<lengths.length-1&&left>lengths[idx])left-=lengths[idx++];\n const f=lengths[idx]>0?Math.max(0,Math.min(1,left/lengths[idx])):0;\n const p=points[idx].map((v,k)=>v+(points[idx+1][k]-v)*f),ground=sample(p[0],p[2]);if(Number.isFinite(ground))p[1]=ground;\n return {point:p,lowestY:p[1]+.045*Math.sin(u*Math.PI*8)**2*Math.sin(Math.PI*u),progress:u};\n}\nfunction adventureRoute(m,pond,sample,t){"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "return {exit:e,length,point,lowestY:point[1]-.38*(1-rise)+hop,u,excavated,exitOpening,p};",
    "b": "if(t>=36){const shore=[ex-.10*Math.sin(18*.6)**2,sample(ex-.10*Math.sin(18*.6)**2,ez+.16*Math.sin(18*.6)),ez+.16*Math.sin(18*.6)];const back=circusReturn(t+24,shore,[.10,0,.92],sample);return{exit:e,length,point:back.point,lowestY:back.lowestY,u,excavated,exitOpening,p};}\n return {exit:e,length,point,lowestY:point[1]-.38*(1-rise)+hop,u,excavated,exitOpening,p};"
  },
  {
    "file": "rabbit-tunnel-d08f.js",
    "a": "phase=seconds<15.5?'underground':seconds<18?'emerging':'shore';",
    "b": "phase=seconds<15.5?'underground':seconds<18?'emerging':seconds<36?'shore':seconds<44?'return':'circus';"
  },
  {
    "file": "02cz-3d.js",
    "a": "function animate(entries,t,campDraft,globalTime=t){",
    "b": "function stageAlign(parts,at,sample){\n const pts=parts.flatMap(p=>p.points||[]);if(!pts.length)return false;\n const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];\n for(const p of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}\n const y=sample(at[0],at[1]);if(!Number.isFinite(y))return false;\n const delta=[at[0]-(lo[0]+hi[0])/2,y-lo[1],at[1]-(lo[2]+hi[2])/2];\n for(const part of parts)part.points=part.points.map(q=>q.map((v,i)=>v+delta[i]));\n return true;\n}\n  const adventureStageOn=()=>!!(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search));\n  const adventureStagePosition=[.68,.92];\n  const adventureStageSample=(x,z)=>window.AstralTerrainD14B?.sample?.(x,z);\n  function animate(entries,t,campDraft,globalTime=t){"
  },
  {
    "file": "02cz-3d.js",
    "a": "window.AstralJugglingD11?.apply?.(validEntries,d08c1Parts,globalTime);",
    "b": "if(adventureStageOn()){\n      const assistant=validEntries.find(e=>resolve(e.id)?.name==='Taikurin apulainen');\n      if(assistant){const parts=d08c1Parts(assistant.id);stageAlign(parts,adventureStagePosition,adventureStageSample);\n        window.AstralJugglingD11?.apply?.(validEntries,d08c1Parts,globalTime,()=>{const entity=resolve(assistant.id),reference=entity.indices.map(i=>({...strokes[i],points:clone(base.get(i))}));window.AstralAssistantMotionD16M?.pose?.(reference,{...assistant,clip:'juggle',start:0},0);return stageAlign(reference,adventureStagePosition,adventureStageSample)?reference:null;});\n      }else window.AstralJugglingD11?.apply?.(validEntries,d08c1Parts,globalTime);\n    }else window.AstralJugglingD11?.apply?.(validEntries,d08c1Parts,globalTime);"
  },
  {
    "file": "juggling-d11.js",
    "a": "function emit(entries,getParts,t){",
    "b": "function scriptedBall(trajectory,elapsed,index,launch,live){\n const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},blend=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u);\n const held=live[index%2?'right':'left'].slice();if(index!==1)held[0]+=(index===0?1:-1)*.041;\n const t=Math.max(0,Math.min(8,elapsed)),curve=trajectory(t,index,3,launch,'assistant');\n let xyz=curve.position.slice(),phase=curve.phase;\n if(phase==='held')xyz=held.slice();\n else if(phase==='catch'){const local=t-index*1.27/3,cycle=Math.max(0,Math.floor(local/1.27)),progress=(Math.max(0,local)%1.27)/1.27;xyz=blend(xyz,live[((index+cycle)&1)?'left':'right'],smooth((progress-.94)/.06));}\n if(t>=7.16){xyz=blend(trajectory(7.16,index,3,launch,'assistant').position,held,smooth((t-7.16)/.84));phase=t>=8?'caught':'catch';}\n return {xyz,phase,velocityY:t>=8?0:curve.velocityY};\n}\nfunction emitAdventure(entries,getParts,t,reference){\n balls=[];faces=[];if(t<68||t>80)return true;\n const entry=locate(entries,'assistant'),parts=entry?getParts(entry.id):null,rest=reference?.();if(!parts?.length||!rest?.length)return false;\n const live=hands(parts,'assistant'),launch=hands(rest,'assistant');if(!live||!launch)return false;\n const colors=[[.98,.24,.21],[.14,.54,.97],[.99,.76,.17]];\n for(let i=0;i<3;i++){const b=scriptedBall(ballTrajectory,t-68,i,launch,live),radius=.055;balls.push({...b,id:'seikkailu01-ball-'+i,sourceActorId:entry.id,index:i,radius});faces.push(...sphere(b.xyz,radius,colors[i],8));}return true;\n}\nfunction emit(entries,getParts,t,reference){\n if(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search))return emitAdventure(entries,getParts,t,reference);"
  }
];
const files=new Map();for(const {file,a,b} of patches){const s=files.get(file)??fs.readFileSync(d+file,'utf8');assert.equal(s.split(a).length,2,'unique '+file+': '+a.slice(0,70));files.set(file,s.replace(a,()=>b));}for(const [file,s] of files){new vm.Script(s);fs.writeFileSync(d+file,s);}
function circusReturn(t,shore,stage,sample){
 const points=[shore,[shore[0]-.55,shore[1],shore[2]-.50],[.25,shore[1],1.65],stage];
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[2]-points[i][2])),total=lengths.reduce((a,b)=>a+b,0),u=Math.max(0,Math.min(1,(t-60)/8)),distance=total*u*u*(3-2*u);
 let idx=0,left=distance;while(idx<lengths.length-1&&left>lengths[idx])left-=lengths[idx++];
 const f=lengths[idx]>0?Math.max(0,Math.min(1,left/lengths[idx])):0;
 const p=points[idx].map((v,k)=>v+(points[idx+1][k]-v)*f),ground=sample(p[0],p[2]);if(Number.isFinite(ground))p[1]=ground;
 return {point:p,lowestY:p[1]+.045*Math.sin(u*Math.PI*8)**2*Math.sin(Math.PI*u),progress:u};
}
function stageAlign(parts,at,sample){
 const pts=parts.flatMap(p=>p.points||[]);if(!pts.length)return false;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
 const y=sample(at[0],at[1]);if(!Number.isFinite(y))return false;
 const delta=[at[0]-(lo[0]+hi[0])/2,y-lo[1],at[1]-(lo[2]+hi[2])/2];
 for(const part of parts)part.points=part.points.map(q=>q.map((v,i)=>v+delta[i]));
 return true;
}
function scriptedBall(trajectory,elapsed,index,launch,live){
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},blend=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u);
 const held=live[index%2?'right':'left'].slice();if(index!==1)held[0]+=(index===0?1:-1)*.041;
 const t=Math.max(0,Math.min(8,elapsed)),curve=trajectory(t,index,3,launch,'assistant');
 let xyz=curve.position.slice(),phase=curve.phase;
 if(phase==='held')xyz=held.slice();
 else if(phase==='catch'){const local=t-index*1.27/3,cycle=Math.max(0,Math.floor(local/1.27)),progress=(Math.max(0,local)%1.27)/1.27;xyz=blend(xyz,live[((index+cycle)&1)?'left':'right'],smooth((progress-.94)/.06));}
 if(t>=7.16){xyz=blend(trajectory(7.16,index,3,launch,'assistant').position,held,smooth((t-7.16)/.84));phase=t>=8?'caught':'catch';}
 return {xyz,phase,velocityY:t>=8?0:curve.velocityY};
}
const sample=(x,z)=>-.57+.01*Math.sin(x+z),start=[1.5,-.57,3.1],stage=[.10,0,.92];let last=-1;for(let i=0;i<=80;i++){const a=circusReturn(60+i/10,start,stage,sample);assert.ok(a.point.every(Number.isFinite)&&a.progress>=last&&a.lowestY>=a.point[1]);last=a.progress;}assert.ok(Math.abs(circusReturn(68,start,stage,sample).point[0]-stage[0])<1e-9);
const source=files.get('juggling-d11.js'),j1=source.indexOf('function lerp('),j2=source.indexOf('function sphere(',j1);const trajectory=vm.runInNewContext('const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),G=9.81,WORLD_SCALE=.25;'+source.slice(j1,j2)+';ballTrajectory;');const launch={left:[.55,-.1,.92],right:[.8,-.1,.92]},live={left:[.54,-.08,.94],right:[.81,-.08,.94]};for(let i=0;i<=80;i++)for(let k=0;k<3;k++){const a=scriptedBall(trajectory,i/10,k,launch,live);assert.ok(a.xyz.every(Number.isFinite));if(i===80)assert.equal(a.phase,'caught');}
console.log('SEIKKAILU01_CIRCUS_FIXTURES '+JSON.stringify({returnSamples:81,ballSamples:243,fullBrowser:false,phone:false,completeAdventure:false}));
