/* F2a: explicit relationship states and non-destructive detach. */
(function(root){'use strict';
const A=root.AstralPlace01Attach;
if(!A)throw Error('Missing attachment geometry core');
const relation=parts=>parts?.find(p=>p.placeAttachment)?.placeAttachment||null;
function inspect(parts,child,parent){const g=A.groups(parts),c=g.get(child),p=g.get(parent),l=relation(c);
 if(!c)return {state:'no-child',canLink:false,canUnlink:false};
 if(l)return {state:!g.has(l.parent)?'missing-parent':l.parent===parent?'linked':'other-parent',parent:l.parent,canLink:false,canUnlink:true};
 if(!p)return {state:'no-parent',canLink:false,canUnlink:false};
 if(child===parent)return {state:'same',canLink:false,canUnlink:false};
 const seen=new Set([child]);let cur=parent;
 while(cur){if(seen.has(cur))return {state:'cycle',canLink:false,canUnlink:false};seen.add(cur);cur=relation(g.get(cur))?.parent;}
 return {state:'free',canLink:true,canUnlink:false};
}
function link(parts,child,parent){const check=inspect(parts,child,parent);if(check.state==='linked')return {ok:true,changed:false,code:'already-linked'};if(!check.canLink)return {ok:false,changed:false,code:check.state};
 if(!A.link(parts,child,parent))return {ok:false,changed:false,code:'invalid-anchor'};return {ok:true,changed:true,code:'linked'};}
function unlink(parts,child){const c=A.groups(parts).get(child);if(!c)return {ok:false,changed:false,code:'no-child'};if(!relation(c))return {ok:true,changed:false,code:'already-free'};
 for(const p of c)delete p.placeAttachment;return {ok:true,changed:true,code:'unlinked'};}
root.AstralPlace01Relations=Object.freeze({inspect,relation,link,unlink});
})(typeof window==='undefined'?globalThis:window);