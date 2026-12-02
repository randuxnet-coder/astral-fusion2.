import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyPivotPicker(engineSource,historySource,pivotCandidates){
 const p={sourceId:'arm',jointRig:{id:'a',parent:null,pivotIndex:0},points:[[0,0,1],[0,0,2],[2,0,0],[20,0,0],[0,2,0],[0,0,3],[0,0,-1]]};
 const distance=(q,e)=>q[2]===3?null:{dist:Math.hypot(q[0]-e.clientX,q[1]-e.clientY),depth:q[2]};
 const event={clientX:0,clientY:0};
 assert.deepEqual(pivotCandidates(p,distance,event,5).map(x=>x.index),[1,0,6,2,4]);
 assert.equal(pivotCandidates({...p,jointRig:null},distance,event,5).length,0);
 const handlers={},stage={addEventListener:(name,fn)=>{handlers[name]=fn;}},classes=new Set(),canvas={contains:()=>false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},setPointerCapture(){}};
 const bridge={rigParts:()=>[p],rigPivotCandidates:()=>pivotCandidates(p,distance,event,5),rigPivotPoint:(_owner,_part,index)=>p.points[index],invalidate(){}};
 const window={AstralAnimationBridge:bridge},document={documentElement:{lang:'fi'},createElement:()=>({}),head:{append(){}}};
 vm.runInNewContext(engineSource,{window,document});vm.runInNewContext(historySource,{window,document});
 const j=window.AstralJointD07f,g=window.AstralJointD07g;
 assert.ok(j.install(stage,canvas));let hits=null;
 const ev=(type,x=0,id=1)=>({type,target:canvas,pointerType:'touch',pointerId:id,clientX:x,clientY:0,preventDefault(){},stopImmediatePropagation(){}});
 assert.ok(j.startPivotPick('actor','arm',v=>{hits=v;}));assert.ok(j.status().armed);
 handlers.pointerdown(ev('pointerdown'));handlers.pointerup(ev('pointerup'));assert.equal(hits[0].index,1);assert.equal(j.status().armed,false);
 assert.ok(g.selectPivot('actor','arm',1));assert.equal(g.status().index,1);assert.equal(g.polygons().length,8);
 hits=null;assert.ok(j.startPivotPick('actor','arm',v=>{hits=v;}));handlers.pointerdown(ev('pointerdown'));handlers.pointermove(ev('pointermove',30));handlers.pointerup(ev('pointerup',30));assert.equal(hits,null);
 assert.ok(j.startPivotPick('actor','arm',v=>{hits=v;}));handlers.pointerdown(ev('pointerdown'));handlers.pointercancel(ev('pointercancel'));assert.equal(hits,null);assert.equal(j.status().armed,false);
 assert.ok(j.startPivotPick('actor','arm',v=>{hits=v;}));assert.ok(j.cancel());assert.equal(j.status().armed,false);
 console.log('RIG01c5a PASS bounded native vertex magnet candidates, exact point marker, exclusive D07f tap/cancel and no drag selection (VM)');
}
