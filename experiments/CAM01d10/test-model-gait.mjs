import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
import '../../place01-transform.js';import '../../place01-attach.js';import '../../place01-relations.js';import '../../human-joints01d6.js';
import {poseModel,inspectModel} from './model-gait.mjs';import {createModelGait} from '../CAM01d11/model-gait-adapter.mjs';import {createAssistantRigBridge} from '../CAM01d12/assistant-rig-bridge.mjs';import {createAssistantGaitRuntime} from '../CAM01d12/assistant-gait-runtime.mjs';import {composeAssistantGait} from '../CAM01d12/assistant-gait-compose.mjs';import {createGait} from '../CAM01d8/human-walk01d8.mjs';
const d='dist/liitutaulu/',s=fs.readFileSync(d+'02cz-3d.js','utf8');
const Q=globalThis.AstralHumanJoints01d6,X=globalThis.AstralPlace01Transform,A=globalThis.AstralPlace01Attach,R=globalThis.AstralPlace01Relations,near=(a,b,msg='numeric')=>assert.ok(Math.abs(a-b)<1e-7,msg+': '+a+' '+b),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));let uid=0;const ctx=vm.createContext({document:{readyState:'loading',documentElement:{lang:'fi'},addEventListener(){},querySelector:()=>true,getElementById:()=>null},localStorage:{getItem:()=>null},console,crypto:{randomUUID:()=>('00000000-0000-4000-8000-'+String(++uid).padStart(12,'0'))}});ctx.window=ctx;
function extract(a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
vm.runInContext('const b13c5Kinds=["sphere","cylinder","cone","line"].map(id=>({id}));'+extract('function b13c5Compute(','function b13c5PreviewUpdate()')+';window.AstralLinkedGeometryB13C5={compute:b13c5Compute};'+extract('function n3Rodrigues(','function n3Apply('),ctx);
for(const n of ['xyz-skin.js','dragon-d01.js','dragon-joints.js','dragon-flight.js','dragon-fold01b1.js','terrain-feet01d2.js','terrain-body01d3.js','dragon-walk01b2.js','dragon-landing01c1.js','route-flight01f3c.js','attachment-d08a.js','d16zb-magician-model.js','d16w-finger-joints.js','rider01f3.js','place01-support.js','rider-contact01d5.js','human-joints01d6.js','rider-pose01d4.js','joint-d07f.js'])vm.runInContext(fs.readFileSync(d+n,'utf8'),ctx);
const H=ctx.AstralHumanJoints01d6,GH=createAssistantRigBridge(H),rot=ctx.n3Rodrigues,D=ctx.AstralJointD07f,W=ctx.AstralRiderPose01d4;
vm.runInContext(fs.readFileSync(d+'d16l-assistant.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(d+'d16m-motion.js','utf8'),ctx);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const clone=p=>JSON.parse(JSON.stringify(p));
const counts={magician:0,assistant:0};
for(const kind of ['magician','assistant'])for(const yaw of [0,45,90,180])for(const scale of [.5,1,1.5]){
 const parts=kind==='magician'?ctx.AstralRider01f3.wizardParts(ctx.AstralAttachmentD08a,ctx.AstralMagicianModelD16ZB,ctx.AstralMagicianHandsD16W,ctx.AstralSkin,'wizard-'+(++uid)):ctx.AstralAssistantD16L.makeParts(false);
 if(kind==='assistant')for(let i=0;i<parts.length;i++){parts[i].actorName='Taikurin apulainen';parts[i].sourceId='assistant-'+i;}
 const placement=X.plan(parts,[0,0,0],[0,yaw,0],scale,'absolute',()=>0);assert.ok(placement);
 for(let i=0;i<parts.length;i++)parts[i].points=placement.points[i];
 if(kind==='magician')assert.ok(H.commit(H.upgrade(parts)));
 const modelH=kind==='assistant'?GH:H;const rig=inspectModel(parts,modelH);assert.equal(rig.kind,kind);const baseline=JSON.stringify(parts);
 const adapter=createModelGait(parts,modelH,{heading:[0,1]});let adapterFrames=0;
 for(let step=1;step<=12;step++){
  const before=JSON.stringify(parts),frame=adapter.frame(adapter.stepLength*step*.08);
  assert.ok(frame.ok,kind+' CAM01d11 '+step+' '+frame.reason);
  assert.equal(frame.kind,kind);assert.ok(frame.parts.every(p=>p.points.every(q=>q.every(Number.isFinite))));
  assert.equal(JSON.stringify(parts),before,'adapter must not mutate native model');
  assert.notEqual(frame.parts,parts);adapterFrames++;
 }
 assert.equal(adapterFrames,12);assert.equal(JSON.stringify(parts),baseline);
 assert.equal(adapter.reset(),true);
 if(kind==='assistant'){
  const runtime=createAssistantGaitRuntime(parts,GH,{heading:[Math.sin(yaw*Math.PI/180),Math.cos(yaw*Math.PI/180)],speed:.08,heightAt:()=>0});
  let runtimeFrames=0;
  for(let tick=1;tick<=12;tick++){
   const before=JSON.stringify(parts),frame=runtime.frameAt(tick*.12);
   assert.ok(frame.ok,'CAM01d12b runtime '+tick+' '+frame.reason);
   assert.equal(frame.kind,'assistant');assert.equal(frame.time,tick*.12);
   assert.ok(frame.parts.every(p=>p.points.every(q=>q.every(Number.isFinite))));
   assert.equal(JSON.stringify(parts),before,'runtime must not mutate native strokes');
   runtimeFrames++;
  }
  assert.equal(runtimeFrames,12);
  assert.ok(runtime.frameAt(.5).ok,'runtime must support backward timeline seek');
  assert.equal(runtime.snapshot().time,.5);
  assert.equal(runtime.reset(),true);
  assert.ok(runtime.frameAt(.12).ok,'runtime reset must restart timeline');
 }

 const heading=[Math.sin(yaw*Math.PI/180),0,Math.cos(yaw*Math.PI/180)];
 const L=Math.min(...rig.legs.map(l=>dist(l.hip,l.knee)+dist(l.knee,l.ankle)));
 const floor=(x,z)=>.01*x+.015*z;
 const gait=createGait({position:[0,0,0],heading,stepLength:L*.08,footSpacing:L*.18,clearance:L*.035,heightAt:floor});
 const init=gait.snapshot();
 for(let k=1;k<=24;k++){
  const move=mul(heading,L*.006*k),frame=gait.advance([move[0],0,move[2]]);
  const body=clone(parts);for(const p of body)p.points=p.points.map(q=>add(q,[move[0],-L*.13,move[2]]));
  const targets={};
  for(const l of rig.legs){const off=delta(frame[l.side],init[l.side]);targets[l.side]=add(l.ankle,off);}
  const before=JSON.stringify(body),result=poseModel(body,modelH,targets,heading);
  assert.ok(result.ok,kind+' '+yaw+' '+scale+' '+k+' '+result.reason);
  assert.equal(JSON.stringify(body),before);assert.equal(JSON.stringify(parts),baseline);
  const posed=inspectModel(result.parts,modelH),base=inspectModel(body,modelH);
  for(const leg of posed.legs){
   const old=base.legs.find(l=>l.side===leg.side);
   near(dist(leg.hip,leg.knee),dist(old.hip,old.knee),'upper');
   near(dist(leg.knee,leg.ankle),dist(old.lowerStart||old.knee,old.ankle),'lower');
   near(dist(leg.ankle,targets[leg.side]),0,'ankle target');
   if(leg.lowerStart)near(dist(leg.knee,leg.lowerStart),0,'knee seam');
   for(let i=0;i<leg.shoes.length;i++){near(dist(leg.shoes[i].points[0],leg.ankle),dist(old.shoes[i].points[0],old.ankle),'shoe offset');}
  }
  const affected=new Set(base.legs.flatMap(l=>[l.line,l.upper,l.lower,...l.shoes]).filter(Boolean));
  for(let i=0;i<body.length;i++)if(!affected.has(body[i]))assert.equal(JSON.stringify(result.parts[i]),JSON.stringify(body[i]));
  counts[kind]++;
 }
 const bad=poseModel(parts,modelH,{left:[1e5,1e5,1e5],right:[1e5,1e5,1e5]},heading);assert.equal(bad.ok,false);assert.equal(JSON.stringify(parts),baseline);
}
// CAM01d12d: preserve the existing D16M upper-body pose while replacing only the native gait legs.
{
 const parts=ctx.AstralAssistantD16L.makeParts(false);
 for(let i=0;i<parts.length;i++){parts[i].actorName='Taikurin apulainen';parts[i].sourceId='compose-'+i;}
 const runtime=createAssistantGaitRuntime(parts,GH,{heading:[0,1],speed:.08,heightAt:()=>0});
 const frame=runtime.frameAt(.12);assert.ok(frame.ok,'CAM01d12d source gait '+frame.reason);
 const current=clone(parts),lower=/^(Vasen|Oikea) (reisi|sääri|juhlakengän kärki|kengän korko) · D16L$/;
 const beforeD16M=JSON.stringify(current);
 assert.equal(ctx.AstralAssistantMotionD16M.pose(current,{clip:'walk',start:0},.4),true,'native D16M walk pose executes');
 const currentBefore=JSON.stringify(current),sourceBefore=JSON.stringify(parts);
 assert.notEqual(currentBefore,beforeD16M,'native D16M pose changes the character');
 const upper=current.find(p=>!lower.test(p.name));assert.ok(upper,'upper-body part exists');
 const upperBefore=JSON.stringify(upper.points);
 const lowerBefore=parts.filter(p=>lower.test(p.name));
 assert.ok(lowerBefore.some(p=>JSON.stringify(p.points)!==JSON.stringify(current.find(q=>q.name===p.name).points)),'D16M walk also poses the lower body');
 const composed=composeAssistantGait(current,frame.parts);assert.ok(composed.ok,'CAM01d12d compose '+composed.reason);
 assert.equal(composed.replaced.length,8);
 const resultUpper=composed.parts.find(p=>p.name===upper.name);assert.equal(JSON.stringify(resultUpper.points),upperBefore,'actual D16M upper-body pose preserved');
 for(const name of composed.replaced){const a=composed.parts.find(p=>p.name===name),b=frame.parts.find(p=>p.name===name);assert.equal(JSON.stringify(a.points),JSON.stringify(b.points),'gait lower body copied '+name);}
 for(const p of current)if(!lower.test(p.name)){assert.equal(JSON.stringify(composed.parts.find(q=>q.name===p.name).points),JSON.stringify(p.points),'all non-leg D16M parts preserved '+p.name);}
 assert.equal(JSON.stringify(current),currentBefore,'current D16M pose not mutated');assert.equal(JSON.stringify(parts),sourceBefore,'native source strokes not mutated');
 assert.equal(composed.parts.length,current.length);
}
console.log('CAM01d12d ASSISTANT_GAIT_COMPOSITION_PASS '+JSON.stringify({counts,sharedSolver:true,nativeModels:true,kneeSeam:true,shoeAndHeel:true,originalsUnchanged:true,adapterFrames:24,runtimeFrames:12,renderLoopIntegrated:false,physicalPhone:false}));
