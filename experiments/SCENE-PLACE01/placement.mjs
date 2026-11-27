import {instanceTransform} from './transform.mjs';
export function placement(initial={}){
 function validate(v){
  const next=structuredClone(v);
  instanceTransform(next);
  return next;
 }
 let draft=validate({position:[0,0,0],rotation:[0,0,0],scale:1,...initial}),active=true;
 function check(){if(!active)throw Error('placement closed');}
 return Object.freeze({
  preview(){check();return structuredClone(draft);},
  update(patch){check();draft=validate({...draft,...patch});return structuredClone(draft);},
  confirm(){check();const result=structuredClone(draft);active=false;return result;},
  cancel(){check();active=false;},
  get active(){return active;}
 });
}
