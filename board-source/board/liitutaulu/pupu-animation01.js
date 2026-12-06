/* PUPU-ANIM-01 — speed-synchronised rabbit locomotion sampler.
 * Pure deterministic pose sampling; no editor state, persistence, or network access.
 */
(()=>{'use strict';
if(window.AstralPupuAnimation01)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function sample(input={}){
 const time=Number(input.time)||0;
 const speed=Math.max(0,Number(input.speed)||0);
 const maxSpeed=Math.max(.1,Number(input.maxSpeed)||5.5);
 const ratio=clamp(speed/maxSpeed,0,1);
 const gait=smooth(ratio/.72);
 const moving=smooth(ratio/.12);
 const phase=time*(2.2+ratio*8.6);
 const stride=Math.sin(phase), opposite=Math.sin(phase+Math.PI);
 const lift=Math.max(0,Math.cos(phase*2));
 const airborne=!!input.airborne;
 const vertical=Number(input.verticalVelocity)||0;
 const turn=clamp(Number(input.turnRate)||0,-3,3);
 const braking=clamp(Number(input.braking)||0,0,1);
 const jump=airborne?1:0;
 const a={
  'shoulder-L':(stride*.24*gait)+(jump*.24),
  'shoulder-R':(opposite*.24*gait)+(jump*.24),
  'elbow-L':(-Math.max(0,-stride)*.34*gait)+(jump*.12),
  'elbow-R':(-Math.max(0,-opposite)*.34*gait)+(jump*.12),
  'hip-L':(opposite*.42*gait)-(jump*.34),
  'hip-R':(stride*.42*gait)-(jump*.34),
  'knee-L':(Math.max(0,stride)*.48*gait)+(jump*.18),
  'knee-R':(Math.max(0,opposite)*.48*gait)+(jump*.18),
  neck:clamp(-vertical*.035,-.16,.16)+braking*.12,
  'ear-L':Math.sin(time*2.1)*.07+Math.max(0,vertical)*.018,
  'ear-R':Math.sin(time*2.1+.18)*.07+Math.max(0,vertical)*.018,
  'tail-root':Math.sin(phase*.5)*(.06+.08*gait),
  'spine-pitch':Math.sin(phase*2)*(.025+.075*gait)+jump*.08+braking*.10,
  'body-bounce':moving*(.012+lift*.035*gait)
 };
 // Landing compression is short and driven by the current downward velocity.
 if(input.landing){const impact=clamp(Math.abs(vertical)/5,0,1);a['spine-pitch']+=impact*.12;a['knee-L']+=impact*.12;a['knee-R']+=impact*.12;}
 // A turn produces a modest coordinated lean; the caller applies this around the torso.
 a['body-lean']=-turn*.045;
 return Object.freeze({phase,ratio,gait,moving,angles:Object.freeze(a),airborne,braking});
}
window.AstralPupuAnimation01=Object.freeze({version:'PUPU-ANIM-01',sample});
})();