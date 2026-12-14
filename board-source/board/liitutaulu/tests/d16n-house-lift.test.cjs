const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const events=[];
const window={
 dispatchEvent:event=>events.push(event),
 AstralWizardStarterD16K:{complete:async()=>({ok:true,rooms:17})},
 AstralElevatorD16M:{insert:options=>({
  ok:true,shaftId:'shaft-1',cabinId:'cabin-1',
  model:{dimensions:{shaftWidth:.78,shaftDepth:.82}},
  controller:{
   call:actorId=>({ok:true,needsFloor:true,actorId}),
   attachRider:()=>true,
   selectFloor:(floor,actorId)=>({ok:true,floor,actorId}),
   step:dt=>({state:'moving',dt}),
   detachRider:()=>true
  }
 })}
};
window.CustomEvent=class CustomEvent{constructor(type,init){this.type=type;this.detail=init.detail;}};
const localStorage={setItem(){},getItem(){return null;}};
const context={window,document:{body:{id:'astral-3d-active'}},localStorage,CustomEvent:window.CustomEvent,Date,Number,String,Math,Promise};
vm.runInNewContext(fs.readFileSync(require.resolve('../d16n-house-lift.js'),'utf8'),context);
(async()=>{
 const api=window.AstralWizardHouseLiftD16N;
 assert.ok(api);
 const built=await api.build();
 assert.equal(built.ok,true);
 assert.equal(built.house.rooms,17);
 assert.equal(built.lift.shaftId,'shaft-1');
 assert.equal(api.call('wizard').needsFloor,true);
 assert.equal(api.selectFloor(2,'wizard').floor,2);
 assert.equal(api.step(.016).state,'moving');
 assert.ok(events.some(event=>event.type==='astral:wizard-house-lift-ready'));
 console.log('D16N PASS');
})().catch(error=>{console.error(error);process.exitCode=1;});
