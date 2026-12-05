// CAM01d12d: compose the gait lower body over the existing D16M upper-body pose.
// This is an isolated adapter; it is not wired into the production render loop.
const LOWER_BODY=/^(Vasen|Oikea) (reisi|sääri|juhlakengän kärki|kengän korko) · D16L$/;
const clone=parts=>parts.map(p=>({...p,points:p.points.map(q=>q.slice())}));
const fail=reason=>({ok:false,reason});
export function composeAssistantGait(currentParts,gaitParts){
  if(!Array.isArray(currentParts)||!Array.isArray(gaitParts)||!currentParts.length||!gaitParts.length)return fail('parts');
  const current=new Map(),gait=new Map();
  for(const p of currentParts){if(typeof p.name!=='string'||!Array.isArray(p.points)||p.points.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)))return fail('current-geometry');if(LOWER_BODY.test(p.name)){if(current.has(p.name))return fail('duplicate-current');current.set(p.name,p);}}
  for(const p of gaitParts){if(typeof p.name==='string'&&LOWER_BODY.test(p.name)){if(!Array.isArray(p.points)||p.points.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)))return fail('gait-geometry');if(gait.has(p.name))return fail('duplicate-gait');gait.set(p.name,p);}}
  if(current.size!==8||gait.size!==8)return fail('incomplete-lower-body');
  for(const [name,p] of current){const q=gait.get(name);if(!q||p.points.length!==q.points.length)return fail('topology:'+name);}
  const output=clone(currentParts),byName=new Map(output.map(p=>[p.name,p]));
  for(const [name,p] of gait)byName.get(name).points=p.points.map(q=>q.slice());
  return {ok:true,parts:output,replaced:[...gait.keys()]};
}
