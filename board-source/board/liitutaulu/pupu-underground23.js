/* PUPU-UNDERGROUND-23 — one bounded underground habitat, no maze generation.
 * A single chamber joins the two existing surface entrances through one short tunnel.
 */
(()=>{'use strict';
const depth=1.38;
const chamber=Object.freeze({x:.05,z:.18,radiusX:2.55,radiusZ:2.15,ceiling:1.55});
const tunnel=Object.freeze(Array.from({length:7},(_,i)=>{const u=(i+1)/8;return Object.freeze({x:-4.4+(4.5+4.4)*u,z:4.2+(-3.8-4.2)*u,radius:.88});}));
const rocks=Object.freeze([
 {x:-1.55,z:.45,sx:.38,sy:.30,sz:.34},{x:1.72,z:-.55,sx:.43,sy:.26,sz:.36},
 {x:.85,z:1.25,sx:.28,sy:.22,sz:.32},{x:-.72,z:-1.30,sx:.34,sy:.27,sz:.30},
 {x:-3.15,z:2.95,sx:.27,sy:.24,sz:.30},{x:3.1,z:-2.65,sx:.32,sy:.25,sz:.28}
].map(Object.freeze));
const crystals=Object.freeze([{x:-1.1,z:-.45,h:.62},{x:1.15,z:.72,h:.48},{x:2.35,z:-1.05,h:.38}].map(Object.freeze));
function sample(elapsed){const t=Math.max(0,Math.min(1,(Number(elapsed)||0)/5.8));return Object.freeze({visible:t>=1.65/5.8&&t<=4.85/5.8,depth,progress:t,chamber,tunnel,rocks,crystals});}
window.AstralPupuUnderground23=Object.freeze({version:'PUPU-UNDERGROUND-23',depth,chamber,tunnel,rocks,crystals,sample});
})();