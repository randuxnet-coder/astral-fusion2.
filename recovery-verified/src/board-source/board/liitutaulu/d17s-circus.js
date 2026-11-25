/* ASTRAL D17S: Native XYZ circus scene. Reuses the existing tent, dragon,
   campfire, animator, bridge, timeline, WebGL canvas and collision solver. */
(()=>{'use strict';
if(window.AstralD17S)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
let tentAnchor=[1.25,-.55,-.88],showTime=0;
const T=()=>tentAnchor;
const F=()=>window.AstralCampfire?.config?.().position||[2.6,-.4,.37];
let message=null,busy=false;
function flightFrame(seconds,trim=[0,0,0]){
 if(showTime<20||showTime>=28)return window.AstralDragonFlight.frame(seconds,trim);
 const t=clamp(seconds,0,12),center=T(),fire=F();
 const radius=1.73,angle=-2.3+TAU*1.30*clamp(t/5.9,0,1);
 const travel=[center[0]+radius*Math.cos(angle),center[1]+1.97+.1*Math.sin(t*1.4),center[2]+radius*Math.sin(angle)];
 const final=[fire[0]-.83,fire[1]+1.1,fire[2]-.8];
 const mix=smooth((t-5.65)/1.05);
 const pos=travel.map((v,i)=>v*(1-mix)+final[i]*mix+(trim?.[i]||0)*(1-mix));
 const tangent=[-Math.sin(angle),0,Math.cos(angle)];
 const aim=[fire[0]-final[0],0,fire[2]-final[2]];
 const vx=tangent[0]*(1-mix)+aim[0]*mix,vz=tangent[2]*(1-mix)+aim[2]*mix;
 const yaw=Math.atan2(vz,-vx),c=Math.cos(yaw),s=Math.sin(yaw);
 return {pos,world:([x,y,z])=>[pos[0]+c*x+s*z,pos[1]+y,pos[2]-s*x+c*z]};
}
async function launch(){
 if(busy)return {ok:false,reason:'busy'};
 const A=window.AstralAnimator,U=window.AstralUfoD17A;
 if(!A?.openPresetD16E||!window.AstralCampfire?.edit||!window.AstralTentD08c1?.configure)return {ok:false,reason:'not-ready'};
 if(U?.status?.().parts>0)return {ok:false,reason:'ufo-in-scene'};
 if(!window.AstralBoard3D?.getStatus?.().active)return {ok:false,reason:'open-3d'};
 busy=true;
 try{
  const result=await A.openPresetD16E('circus');
  if(!result?.ok)return result;
  const scene=A.scene(),dragon=scene.entries.find(e=>e.cityRole==='dragon');
  if(scene.circus?.center)tentAnchor=scene.circus.center.slice();
  const camp=window.AstralCampfire.config(),tent=window.AstralTentD08c1.state();
  if(!dragon?.circusOrbit||!camp.enabled||!tent?.enabled)
   return {ok:false,reason:'missing-circus-objects'};
  return{ok:true,sections:scene.timeline?.sections?.length||0,dragon:dragon.id,camp:camp.position.slice(),tent:scene.circus?.center?.slice(),duration:result.duration};
 }catch(e){return{ok:false,reason:e.message}}finally{busy=false}
}
function mount(){
 if(document.getElementById('astral-d17s-circus'))return;
 const css=document.createElement('style');css.id='astral-d17u-circus-visibility';css.textContent='#astral-d17s-circus{display:none}body#astral-3d-active #astral-d17s-circus{display:block}';document.head.append(css);
 const wrap=document.createElement('div');wrap.id='astral-d17s-circus';
 wrap.style.cssText='position:fixed;bottom:157px;right:8px;z-index:1480;max-width:48vw;font:12px system-ui';
 const button=document.createElement('button');button.type='button';button.textContent=tr('🎪 Sirkusesitys','🎪 Circus show');
 button.style.cssText='min-height:44px;padding:7px 10px;border-radius:22px;background:#193451ec;color:#fcecbf;border:1px solid #dbbb83;font:600 12px system-ui;touch-action:manipulation';
 message=document.createElement('div');message.setAttribute('role','status');
 message.style.cssText='max-width:210px;color:#ffe5aa;background:#07192bde;padding:4px;border-radius:5px;font:11px system-ui;display:none';
 button.addEventListener('click',async()=>{
  button.disabled=true;const v=await launch();button.disabled=false;
  message.style.display='block';
  message.textContent=v.ok?tr('Teltta, lohikäärmeen kiertolento ja nuotio samassa esityksessä.','Tent, dragon orbit and campfire in one show.'):
   v.reason==='ufo-in-scene'?tr('Tämä esitys vaatii oman puhtaan työpöydän. UFO-työtä ei muutettu.','This show needs its own clean desk. UFO work was preserved.'):
   tr('Sirkus ei käynnistynyt: ','Circus did not start: ')+String(v.reason);
 });
 wrap.append(button,message);document.body.append(wrap);
}
window.AstralD17S=Object.freeze({version:'D17U2',flightFrame,launch,setTime:t=>{if(Number.isFinite(t))showTime=t;},getTime:()=>showTime});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
