import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyMechanismControls(source,engineSource){
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent='';this.style={};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this[k]=v;}
 }
 const document={documentElement:{lang:'fi'},createElement:tag=>new Node(tag)},window={};
 vm.runInNewContext(engineSource,{window});
 vm.runInNewContext(source,{window,document});
 const rig=[{sourceId:'motor',name:'Moottori',jointRig:{id:'m',parent:null,pivotIndex:0,slideLimits:{x:[-2,2]},limits:{y:[-30,30]}},points:[[0,0,0],[1,0,0]]}];
 const entry={id:'a',mechanismTracks:[]};let calls=[];
 const ctx={entry:()=>entry,rigParts:()=>rig,editMechanism:(owner,edit)=>{calls.push({owner,edit});return {ok:true};}};
 const root=new Node('div'),walk=n=>[n,...n.children.flatMap(walk)],find=(n,label)=>walk(n).find(x=>x['aria-label']===label||x.textContent===label);
 window.AstralJointD07g.renderMechanismControls(root,ctx);
 assert.equal(root.children.length,1);
 const axis=find(root,'Akseli'),kind=find(root,'Liiketyyppi'),apply=find(root,'Vahvista liike');
 axis.value='y';axis.onchange();assert.equal(apply.disabled,true);apply.onclick();assert.equal(calls.length,0);
 axis.value='z';axis.onchange();find(root,'Nopeus °/s').value='-120';apply.onclick();assert.equal(calls[0].owner,'a');assert.equal(calls[0].edit.track.rate,-120);
 kind.value='slide';kind.onchange();assert.equal(apply.disabled,true);axis.value='x';axis.onchange();find(root,'Loppusiirtymä XYZ').value='1.5';apply.onclick();assert.equal(calls[1].edit.track.keys[1].distance,1.5);
 const next=new Node('div');entry.mechanismTracks=[{partId:'motor',kind:'slide',axis:'x',keys:[{t:0,distance:0},{t:1,distance:.5},{t:2,distance:1}]}];
 window.AstralJointD07g.renderMechanismControls(next,ctx);const k=find(next,'Liiketyyppi');k.value='slide';k.onchange();find(next,'Loppusiirtymä XYZ').value='1.8';find(next,'Vahvista liike').onclick();assert.equal(calls[2].edit.track.keys[1].distance,.5);find(next,'Poista kanava').onclick();assert.equal(calls[3].edit.op,'remove');
 const legacy=new Node('div');window.AstralJointD07g.renderMechanismControls(legacy,{...ctx,rigParts:()=>[{sourceId:'old'}]});assert.equal(legacy.children.length,0);
 console.log('RIG01c2 PASS D07g controls spin, slide, intermediate key retention, removal and legacy guard (DOM stub)');
}
