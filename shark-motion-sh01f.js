/* QA02-SHARK01f: independent native swim and leap, reusable across scenes. */
(function(root){'use strict';
const duration=2.4;
function create(){return {swimming:false,orbit:0,wave:0,jumpAge:null,combo:null,jumps:0};}
function busy(s){return s.swimming||s.jumpAge!==null||s.combo!==null;}
function leap(s){if(s.jumpAge!==null)return false;s.jumpAge=0;s.jumps++;return true;}
function command(s,kind){switch(kind){case 'swim':s.swimming=true;s.combo=null;return true;case 'jump':if(s.jumpAge!==null)return false;s.combo=null;return leap(s);case 'combo':if(s.jumpAge!==null)return false;s.swimming=true;s.combo=4;return true;case 'stop':s.swimming=false;s.combo=null;s.jumpAge=null;return true;case 'reset':Object.assign(s,create());return true;default:return false;}}
function step(s,dt){if(!Number.isFinite(dt)||dt<=0||!busy(s))return s;let left=dt;for(let k=0;k<8&&left>1e-10;k++){let h=left;if(s.combo!==null)h=Math.min(h,s.combo);if(s.jumpAge!==null)h=Math.min(h,duration-s.jumpAge);if(s.swimming||s.jumpAge!==null){s.orbit+=h*.85;s.wave+=h;}if(s.combo!==null)s.combo-=h;if(s.jumpAge!==null)s.jumpAge+=h;left-=h;if(s.jumpAge!==null&&s.jumpAge>=duration-1e-9)s.jumpAge=null;if(s.combo!==null&&s.combo<=1e-9){s.combo=null;leap(s);}if(!busy(s))break;}return s;}
function pose(s,b){const u=s.jumpAge===null?0:Math.max(0,Math.min(1,s.jumpAge/duration)),lift=s.jumpAge===null?0:4*u*(1-u)*.85*b.r;return {center:[b.x+Math.cos(s.orbit)*b.orbit,b.y-.035*b.r+lift,b.z+Math.sin(s.orbit)*b.orbit],yaw:s.orbit+Math.PI/2,pitch:s.jumpAge===null?0:.72*Math.sin(2*Math.PI*u),jump:s.jumpAge!==null};}
root.AstralSharkMotionSH01F=Object.freeze({create,busy,command,step,pose,duration});
})(typeof window==='undefined'?globalThis:window);