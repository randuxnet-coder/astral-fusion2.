/* UI03a: extend the existing UI02a policy; one context owner and one panel owner.
   No geometry, animation, storage or camera mutation. */
(function(root){'use strict';
const priority=Object.freeze({'idle':0,'workspace':10,'object':20,'attachment':30,'route':40,'sequence':40,'shark':40,'camera':50,'draw':50,'joints':50,'maintenance':60,'placement':85,'route-editor':90,'recording':95,'playback':95,'sequence-record':95,'sequence-play':95,'nested-route':100});
const rank=s=>priority[s.context]??10;
const active=s=>rank(s)>=85;
function normalize(s){
 if(!s?.visible)return null;
 const ids=new Set(),actions=[];
 for(const a of s.actions||[]){if(!a||!a.id||!a.label||typeof a.run!=='function')continue;const id=String(a.id);if(ids.has(id))continue;ids.add(id);actions.push({id,label:String(a.label),disabled:!!a.disabled,pressed:!!a.pressed,run:a.run});}
 return {context:String(s.context||''),title:String(s.title||''),actions};
}
// Compatibility with older UI02a, unchanged outside UI03a.
function choose(providers){for(const p of providers){const s=p.read();if(s?.visible)return s;}return null;}
function choosePrioritized(entries,previous=null){
 const found=[],faults=[];
 for(const [id,p] of entries){try{const s=normalize(p.read());if(s&&s.actions.length)found.push({...s,providerId:String(id)});}catch(e){faults.push(String(id));}}
 const transactions=found.filter(active),pool=transactions.length?transactions:found;
 const incumbent=pool.find(s=>s.providerId===previous);
 pool.sort((a,b)=>rank(b)-rank(a)||a.providerId.localeCompare(b.providerId));
 // Preserve an already-owned transaction until its provider explicitly finishes.
 const selected=incumbent&&active(incumbent)?incumbent:incumbent&&rank(incumbent)===rank(pool[0])?incumbent:pool[0];
 return {selected:selected||null,faults,conflicts:transactions.filter(s=>s.providerId!==selected?.providerId).map(s=>s.providerId)};
}
function resolvePanel(opened,requested,current){
 const ids=[...new Set(opened)];if(requested&&ids.includes(requested))return requested;if(current&&ids.includes(current))return current;return ids[0]||null;
}
function signature(s){return JSON.stringify(s?{providerId:s.providerId||'',context:s.context,title:s.title,actions:s.actions.map(({id,label,disabled,pressed})=>({id,label,disabled,pressed}))}:null);}
root.AstralQuickPolicyUI02a=Object.freeze({choose,normalize,signature,choosePrioritized,resolvePanel,priority,version:'UI03a'});
})(typeof window==='undefined'?globalThis:window);
