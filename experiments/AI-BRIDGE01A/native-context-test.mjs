// Exercise the actual source resolver/entities/actorParts in isolation, not a mock of their algorithms.
// This is NOT a generated-editor/browser, reload, or persistence test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {readNativeContext,findNativePart} from './native-context.mjs';
const source=readFileSync(new URL('../../board-source/board/liitutaulu/02cz-3d.js',import.meta.url),'utf8');
const block=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start,'source anchor '+a);return source.slice(start,end);};
const nativeCode=block("  const MODEL='astral-dragon-d01';","  const center=p=>")+
 block('  function resolve(id){','  function selection(){')+
 block('  function entities(){','  function restore(redraw=true){')+
 block('  function actorParts(id){','  function selectActor(id){')+
 '\n({resolve,entities,actorParts})';
const stroke=(group,sourceId)=>({_n3:group,sourceId,points:[[0,0,0],[1,1,1]]});
const strokes=[stroke('n3-a','wing'),stroke('n3-a','body'),stroke('n3-b','wing'),stroke('n3-b','dup'),stroke('n3-b','dup'),stroke('n3-b',undefined),stroke(undefined,'loose'),stroke(undefined,undefined)];
const initial=JSON.stringify(strokes);
const native=runInNewContext(nativeCode,{strokes,en:false});
const deps={scope:()=> 'workspace',library:{busy:()=>false,working:()=>({id:'project-a',name:'PRIVATE'})},board:{getStatus:()=>({loaded:true,active:true,playing:false,refreshing:false,saveError:false})},animation:{...native,status:()=>({active:false})}};
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const read=delta=>readNativeContext({...deps,...delta});
const c=read();
check(c.ok&&c.revision===null&&!c.executionEnabled,'inspection only');
check(c.owners.length===2,'native group inventory, no loose strokes or index owners');
check(c.owners[0].id==='group:n3-a'&&c.owners[0].partsComplete,'group a');
check(c.owners[1].id==='group:n3-b'&&c.owners[1].excludedParts===3&&!c.owners[1].partsComplete,'ambiguous and index parts excluded');
check(findNativePart(c,'group:n3-a','wing')?.owner==='group:n3-a','owner-scoped part a');
check(findNativePart(c,'group:n3-b','wing')?.owner==='group:n3-b','same part id under another owner');
check(findNativePart(c,'group:n3-b','dup')===null,'duplicate part');
check(findNativePart(c,'group:n3-b','index:5')===null,'index part');
check(findNativePart(c,'group:n3-a','missing')===null,'missing part');
check(findNativePart(c,'stroke:loose','loose')===null,'stroke not owner');
check(findNativePart(c,'group:n3-a','constructor')===null,'reserved identifier');
check(Object.isFrozen(c)&&Object.isFrozen(c.owners)&&Object.isFrozen(c.owners[0].parts),'deep frozen result');
check(!JSON.stringify(c).includes('PRIVATE')&&!JSON.stringify(c).includes('indices')&&!JSON.stringify(c).includes('points'),'only reference metadata');
check(JSON.stringify(strokes)===initial,'native source unchanged');
strokes.reverse();check(JSON.stringify(read())===JSON.stringify(c),'ordering does not change returned reference identities');strokes.reverse();
check(JSON.stringify(strokes)===initial,'fixture restored');
for(const scope of ['demo','unknown',null])check(read({scope:()=>scope}).reason==='workspace-unavailable','scope '+scope);
check(read({library:{...deps.library,busy:()=>true}}).reason==='project-busy','project busy');
check(read({library:{...deps.library,working:()=>null}}).reason==='project-unavailable','no project');
check(read({animation:{...deps.animation,status:()=>({active:true})}}).reason==='editor-busy','animation preview');
for(const delta of [{loaded:false},{active:false},{playing:true},{refreshing:true},{saveError:true}])check(read({board:{getStatus:()=>({...deps.board.getStatus(),...delta})}}).reason==='editor-busy','board gate');
check(read({animation:{...deps.animation,entities:()=>[...native.entities(),native.entities()[0]]}}).reason==='ambiguous-owner','duplicate owner');
check(read({animation:{...deps.animation,resolve:()=>null}}).reason==='owner-unavailable','missing native resolution');
check(read({animation:{...deps.animation,actorParts:()=>[]}}).reason==='part-inventory-incomplete','truncated part list');
check(read({animation:{...deps.animation,entities:()=>{throw Error('private data')}}}).reason==='native-read-unavailable','redacted exception');
let reads=0;check(read({library:{...deps.library,working:()=>({id:++reads===1?'project-a':'project-b'})}}).reason==='context-changed','project changed');
const many=Array.from({length:101},(_,i)=>stroke('n3-big','part-'+i));
const big=runInNewContext(nativeCode,{strokes:many,en:false});
const limited=read({animation:{...big,status:()=>({active:false})}});
check(limited.ok&&!limited.owners[0].partsComplete&&limited.owners[0].parts.length===0,'real source 100-part cap not silently accepted');
check(JSON.stringify(strokes)===initial,'native input unchanged after rejected reads');
console.log(checks+' native source reference checks PASS');
