import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyRigControlsHistory(historySource,engineSource,animatorSource){
 class Node{constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent='';this.style={};}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}setAttribute(k,v){this[k]=v;}}
 const document={documentElement:{lang:'fi'},createElement:tag=>new Node(tag)},window={};
 vm.runInNewContext(engineSource,{window});vm.runInNewContext(historySource,{window,document});
 const h=window.AstralJointD07g,engine=window.AstralJointD07f;
 const parts=[{sourceId:'arm',name:'Varsi',jointRig:{id:'a',parent:null,pivotIndex:0,limits:{z:[-90,90]}},points:[[0,0,0],[1,0,0]]}];
 const entry={id:'a',jointTracks:[],mechanismTracks:[],rigOverrides:[{partId:'arm',pivotIndex:1,limits:{z:[-30,30]}}]};
 const root=new Node('div'),calls=[];
 h.renderMechanismControls(root,{entry:()=>entry,rigParts:()=>parts,editMechanism:()=>({ok:true}),editRig:(owner,edit)=>{calls.push({owner,edit});return {ok:true};},previewRig:(owner,edit)=>{calls.push({owner,edit,preview:true});return {ok:true};},cancelMechanismPreview:()=>{}});
 const walk=n=>[n,...n.children.flatMap(walk)],find=(label)=>walk(root).find(x=>x['aria-label']===label||x.textContent===label);
 assert.equal(find('Nivelpisteen indeksi').value,'1');
 find('Akseli').value='z';find('Akseli').onchange();assert.equal(find('Kiertoraja max °').value,'30');
 find('Kiertoraja max °').value='45';find('Esikatsele nivelasetukset').onclick();assert.equal(calls[0].preview,true);assert.equal(calls[0].edit.changes.limits.z[1],45);
 find('Vahvista nivelasetukset').onclick();assert.equal(calls[1].owner,'a');assert.equal(calls[1].edit.changes.pivotIndex,1);assert.equal(entry.rigOverrides[0].limits.z[1],30);
 const plain={jointTracks:[],mechanismTracks:[]},settings={...plain,rigOverrides:entry.rigOverrides},motion={...settings,mechanismTracks:[{partId:'arm',kind:'spin',axis:'x',rate:90,space:'local',phase:0,start:0}]};
 const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
 assert.ok(h.remember('a',plain,settings));assert.ok(h.remember('a',settings,motion));
 assert.equal(h.undo('a',motion,()=>false),null);assert.ok(h.canUndo('a',motion));
 same(h.undo('a',motion,()=>true),settings);same(h.undo('a',settings),plain);same(h.redo('a',plain),settings);same(h.redo('a',settings),motion);
 const start=animatorSource.indexOf('let mechanismPreviewDraft=null'),end=animatorSource.indexOf(' const valid=entries.filter',start);assert.ok(start>=0&&end>start);
 const line=animatorSource.slice(end,animatorSource.indexOf('\n',end));
 const entries=[{id:'a',mechanismTracks:[],rigOverrides:[]},{id:'b',mechanismTracks:[]}];
 const result=vm.runInNewContext(animatorSource.slice(start,end)+line+';return valid;}\nmechanismPreviewDraft={owner:"a",rigOverrides:[{partId:"arm",pivotIndex:1}]};drawSceneAt(0);',{entries,BRIDGE:()=>({resolve:()=>true}),window});
 assert.equal(result[0].rigOverrides[0].pivotIndex,1);assert.equal(result[1],entries[1]);assert.equal(entries[0].rigOverrides.length,0);
 console.log('RIG01c4b2 PASS native pivot/limit controls, draft-only preview, shared history and rejected undo guard (DOM stub + VM)');
}
