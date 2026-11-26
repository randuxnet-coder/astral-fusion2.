import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const d='dist/liitutaulu/';const changes=[
  {
    "file": "d16k-starter.js",
    "a": "function addStructure(){",
    "b": "function addStructure(offset=null){"
  },
  {
    "file": "d16k-starter.js",
    "a": "const result=B.insertCharacter(parts,label);",
    "b": "const placed=offset?parts.map(p=>({...p,points:p.points.map(q=>q.map((v,i)=>v+offset[i]))})):parts;\n  const result=B.insertCharacter(placed,label);\n  if(result?.id&&offset&&key==='roof')B.adventureRoofSkin?.(result.id);"
  },
  {
    "file": "d16k-starter.js",
    "a": "version:'D16K',startNew,continueCurrent,complete,restore,",
    "b": "version:'D16K',startNew,continueCurrent,complete,restore,adventureHome:()=>{if(!(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search))||!active())return{ok:false,reason:'isolated-preview-only'};if(window.AstralUfoTransportD17D?.roof?.())return{ok:true,existing:true};return addStructure([-2.70,.85,-3.25]);},"
  },
  {
    "file": "02cz-3d.js",
    "a": "version:'R6',freezeUfoPose:",
    "b": "version:'R6',adventureRoofSkin:id=>{if(!(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search)))return false;const e=resolve(id);if(!e)return false;for(const i of e.indices){const p=strokes[i];if(p.points.length<3)continue;p.edges=p.points.map((_,j)=>[j,(j+1)%p.points.length]);p.skin=window.AstralSkin?.fit?.(p,'solid')||null;}changed();return true;},freezeUfoPose:"
  },
  {
    "file": "ufo-d17a.js",
    "a": "function pickupPlan(values){",
    "b": "function homeFlight(plan,t){\n const d=plan?.roof;if(!d?.ok||!Array.isArray(d.center)||!d.center.every(Number.isFinite)||!Number.isFinite(d.roof?.ridgeY))return null;\n const a=plan.last,b=d.center,smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*smooth(u));\n const cruise=Math.max(a[1],b[1]+1.25,d.roof.ridgeY+1.45,4.25);\n const up=[a[0],cruise,a[2]],over=[b[0],cruise,b[2]];\n return t<=20?a.slice():t<25?blend(a,up,(t-20)/5):t<33?blend(up,over,(t-25)/8):t<39?blend(over,b,(t-33)/6):b.slice();\n}\nfunction pickupPlan(values){"
  },
  {
    "file": "ufo-d17a.js",
    "a": "active.plan=plan;active.transportError=null;const ok=pose(time-80,true);",
    "b": "const dock=world()?.dock?.();if(!dock?.ok){active.transportError=dock?.reason||'roof-dock';return false;}\n plan.roof=dock;active.plan=plan;active.transportError=null;const ok=pose(time-80,true);"
  },
  {
    "file": "ufo-d17a.js",
    "a": "if(t>=m.plan.arrival){",
    "b": "if(m.plan.adventure&&m.plan.roof?.ok&&t>=20){const target=homeFlight(m.plan,t);if(!target)return false;ship=target;}\nelse if(t>=m.plan.arrival){"
  },
  {
    "file": "ufo-d17a.js",
    "a": "legBlend=roof?.ok?smooth((t-(m.plan.total-5))/5):0;",
    "b": "legBlend=roof?.ok?smooth((t-(m.plan.total-5))/5):0;"
  },
  {
    "file": "ufo-d17a.js",
    "a": "if(t===D){\nif(raf)cancelAnimationFrame(raf);",
    "b": "if(t===D){\nif(raf)cancelAnimationFrame(raf);"
  }
];
const files=new Map();for(const {file,a,b} of changes){const s=files.get(file)??fs.readFileSync(d+file,'utf8');assert.equal(s.split(a).length,2,'unique '+file+': '+a.slice(0,70));files.set(file,s.replace(a,()=>b));}for(const [file,s] of files){new vm.Script(s);fs.writeFileSync(d+file,s);}
function homeFlight(plan,t){
 const d=plan?.roof;if(!d?.ok||!Array.isArray(d.center)||!d.center.every(Number.isFinite)||!Number.isFinite(d.roof?.ridgeY))return null;
 const a=plan.last,b=d.center,smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*smooth(u));
 const cruise=Math.max(a[1],b[1]+1.25,d.roof.ridgeY+1.45,4.25);
 const up=[a[0],cruise,a[2]],over=[b[0],cruise,b[2]];
 return t<=20?a.slice():t<25?blend(a,up,(t-20)/5):t<33?blend(up,over,(t-25)/8):t<39?blend(over,b,(t-33)/6):b.slice();
}
const roofSource=files.get('d16k-starter.js'),rp=roofSource.slice(roofSource.indexOf('function piece('),roofSource.indexOf('function addStructure'));const roofParts=vm.runInNewContext('const tr=(fi,en)=>fi;'+rp+';roofParts();').map(p=>({...p,points:p.points.map(q=>q.map((v,i)=>v+[-2.7,.85,-3.25][i]))}));const board=files.get('02cz-3d.js'),df=board.slice(board.indexOf('function ufoD17GHouseRoof'),board.indexOf('function ufoD17GActorBounds'));const dock=vm.runInNewContext(df+';ufoD17GCalculateDock();',{window:{AstralAnimationBridge:{entities:()=>[{id:'roof',name:'Taikurin talo · katto'}],resolve:()=>({indices:roofParts.map((_,i)=>i)})}},strokes:roofParts});assert.ok(dock.ok);
const vals=[{"role":"magician","name":"m","found":true,"center":[-0.3,-0.2,0.4]},{"role":"assistant","name":"a","found":true,"center":[0.7,-0.18,0.9]},{"role":"rabbit","name":"r","found":true,"center":[0.1,-0.4,0.92]}],records={},fixtureParts=[{"ufoGroup":"rotor","points":[[1,0,0],[0,0,1]]},{"ufoGroup":"beam","points":[[0,0,0],[0,0,0]],"_ufoBeam":1},{"ufoGroup":"landing","points":[[0.45961940777125593,-0.19,0.4596194077712559],[0.5091168824543142,-0.48,0.5091168824543142]]},{"ufoGroup":"landing","points":[[0.5091168824543142,-0.48,0.5091168824543142],[0.5091168824543142,-0.48,0.5091168824543142]]},{"ufoGroup":"landing","points":[[-0.4596194077712559,-0.19,0.45961940777125593],[-0.5091168824543142,-0.48,0.5091168824543142]]},{"ufoGroup":"landing","points":[[-0.5091168824543142,-0.48,0.5091168824543142],[-0.5091168824543142,-0.48,0.5091168824543142]]},{"ufoGroup":"landing","points":[[-0.459619407771256,-0.19,-0.4596194077712559],[-0.5091168824543143,-0.48,-0.5091168824543142]]},{"ufoGroup":"landing","points":[[-0.5091168824543143,-0.48,-0.5091168824543142],[-0.5091168824543143,-0.48,-0.5091168824543142]]},{"ufoGroup":"landing","points":[[0.4596194077712558,-0.19,-0.459619407771256],[0.5091168824543141,-0.48,-0.5091168824543143]]},{"ufoGroup":"landing","points":[[0.5091168824543141,-0.48,-0.5091168824543143],[0.5091168824543141,-0.48,-0.5091168824543143]]}];let rafCount=0;const window={AstralPreviewStorageUI03b:{isolated:true},AstralUfoTransportD17D:{frameCapture:on=>on?vals:[],cabinFit:()=>({ok:true}),dock:()=>dock,move:(role,p,status,angle)=>{records[role]={p:Array.from(p),status,angle};return true}},AstralAnimationBridge:{invalidate(){throw Error('extra render')}}},document={readyState:'loading',documentElement:{lang:'fi'},addEventListener(){},getElementById(){return null}};const source=files.get('ufo-d17a.js').replace('window.AstralUfoD17A=Object.freeze(',"active={parts:fixtureParts,base:fixtureParts.map(p=>p.points.map(q=>q.slice())),anchor:0,progress:0,playing:false};\nwindow.AstralUfoD17A=Object.freeze(");vm.runInNewContext(source,{window,document,location:{search:'?seikkailu01=1'},requestAnimationFrame:()=>{rafCount++;return 1},cancelAnimationFrame(){},fixtureParts});const api=window.AstralUfoD17A;for(let i=0;i<=200;i++){const t=100+i/10;assert.ok(api.adventureFrame(t)&&!api.status().playing&&api.status().ship.every(Number.isFinite));assert.equal(Object.values(records).filter(x=>x.status==='onboard').length,3);}assert.ok(Math.hypot(...api.status().ship.map((v,i)=>v-dock.center[i]))<1e-8);for(let i=0;i<4;i++){const p=fixtureParts[2+i*2].points[1],target=dock.pads[i];assert.ok(Math.hypot(p[0]-target.x,p[2]-target.z)<2e-5&&Math.abs(p[1]-target.height)<2e-5);}const final=JSON.stringify({ship:api.status().ship,records,parts:fixtureParts});assert.ok(api.adventureFrame(104)&&api.adventureFrame(120));assert.equal(JSON.stringify({ship:api.status().ship,records,parts:fixtureParts}),final);assert.equal(rafCount,0);
console.log('SEIKKAILU01_HOME_FIXTURES '+JSON.stringify({frames:201,feet:4,nativeRoof:true,rewind:true,noExtraRaf:true,fullBrowser:false,phone:false,completeTimeline:true}));
