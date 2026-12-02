import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyUnifiedJointHistory(historySource,engineSource,animatorSource){
 const window={};vm.runInNewContext(engineSource,{window});vm.runInNewContext(historySource,{window});
 const h=window.AstralJointD07g,plain={jointTracks:[],mechanismTracks:[]};
 const spin={partId:'motor',kind:'spin',axis:'z',rate:90,space:'local',phase:0,start:0};
 const joint={partId:'arm',axis:'x',keys:[{t:0,deg:0},{t:2,deg:30}],loop:false};
 const first={...plain,mechanismTracks:[spin]},second={...first,jointTracks:[joint]};
 assert.ok(h.remember('a',plain,first));assert.ok(h.remember('a',first,second));assert.ok(h.canUndo('a',second));
 // Copy VM values into the test realm, then compare structure rather than JSON property order.
 const plainValue=x=>JSON.parse(JSON.stringify(x));
 const same=(actual,expected)=>assert.deepEqual(plainValue(actual),plainValue(expected));
 same(h.undo('a',second),first);
 same(h.undo('a',first),plain);
 same(h.redo('a',plain),first);
 same(h.redo('a',first),second);
 assert.equal(h.undo('b',second),null);
 assert.equal(h.canUndo('a',{...second,mechanismTracks:[]}),false);
 assert.equal(h.canUndo('a',{...second,mechanismTracks:[{...spin,rate:91}]}),false);
 assert.equal(h.canUndo('a',{...second,mechanismTracks:[{space:'local',...spin}]}),true);
 assert.throws(()=>same(first,{...first,mechanismTracks:[{...spin,rate:91}]}),{code:'ERR_ASSERTION'});
 assert.equal(h.remember('a',second,{...second,mechanismTracks:[spin,spin]}),false);
 assert.ok(h.remember('legacy',[],[joint]));same(h.undo('legacy',[joint]),[]);
 same(h.redo('legacy',[]),[joint]);
 h.undo('a',second);assert.ok(h.remember('a',first,plain));assert.equal(h.canRedo('a',plain),false);
 const start=animatorSource.indexOf('let mechanismPreviewDraft=null'),end=animatorSource.indexOf(' const valid=entries.filter',start);
 assert.ok(start>=0&&end>start);
 const line=animatorSource.slice(end,animatorSource.indexOf('\n',end));
 const entries=[{id:'a',mechanismTracks:[]},{id:'b',mechanismTracks:[]}];
 const context={entries,BRIDGE:()=>({resolve:()=>true}),window};
 const result=vm.runInNewContext(animatorSource.slice(start,end)+line+';return valid;}\nmechanismPreviewDraft={owner:"a",tracks:[{rate:90}]};drawSceneAt(0);',context);
 assert.equal(result[0].mechanismTracks[0].rate,90);assert.equal(result[1],entries[1]);assert.equal(entries[0].mechanismTracks.length,0);
 console.log('RIG01c3 PASS chronological joint/mechanism history, actor isolation, redo invalidation, legacy arrays and draft-only preview projection');
}
