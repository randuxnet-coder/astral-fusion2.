/* F1: independent camera pose for each projection; no object data. */
(function(root){'use strict';
const directions=['top','bottom','front','back','left','right'];
const valid=v=>directions.includes(v);
const copy=c=>({...c,focus:c.focus.slice(),eye:c.eye?c.eye.slice():null});
function create(preferred='top'){let last=valid(preferred)?preferred:'top',view='3d';const poses=new Map();return Object.freeze({view:()=>view,last:()=>last,target:()=>view==='3d'?last:'3d',save(c){poses.set(view,copy(c));},select(next,c){if(next!=='3d'&&!valid(next))return false;if(c)poses.set(view,copy(c));view=next;if(valid(next))last=next;return true;},pose(next){const p=poses.get(next);return p?copy(p):null;}});}
root.AstralPlace01Views=Object.freeze({create,directions,valid});
})(typeof window==='undefined'?globalThis:window);