/* Astral D07b: deterministic world-XYZ route follower for any animation actor.
   No independent canvas, no modification to the saved source geometry. */
(()=>{'use strict';
if(window.AstralRouteFollowerD07b)return;
const EPS=1e-8,cache=new Map(),MAX_CACHE=24;
const V=()=>window.AstralRoutesD07a;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,k)=>a.map(x=>x*k);
const norm=a=>Math.hypot(...a);
const unit=a=>{const l=norm(a);return l>EPS?mul(a,1/l):null;};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const scalar=(p,i,k)=>p?.[i]??p?.[k];
// Catmull/Hermite tangent: average neighboring chord directions, bounded by
// the current chord length. This avoids large overshoot on uneven freehand samples.
function tangent(points,i,edge){
 const prev=points[Math.max(0,i-1)],current=points[i],next=points[Math.min(points.length-1,i+1)];
 const a=unit(sub(current,prev)),b=unit(sub(next,current));
 const dir=unit(add(a||b||[0,0,0],b||a||[0,0,0]));
 return dir?mul(dir,Math.min(edge*.68,edge*.45*2)): [0,0,0];
}
function segment(points,index,u){
 const p=points[index],q=points[index+1],length=norm(sub(q,p));
 if(length<EPS)return{point:p.slice(),derivative:[0,0,0]};
 const m0=tangent(points,index,length),m1=tangent(points,index+1,length);
 const u2=u*u,u3=u2*u;
 const coefficients=[2*u3-3*u2+1,u3-2*u2+u,-2*u3+3*u2,u3-u2],
  derivatives=[6*u2-6*u,3*u2-4*u+1,-6*u2+6*u,3*u2-2*u];
 const terms=[p,m0,q,m1];
 const combine=c=>[0,1,2].map(i=>terms.reduce((sum,v,j)=>sum+c[j]*v[i],0));
 return {point:combine(coefficients),derivative:combine(derivatives)};
}
function compile(id){
 const route=V()?.get?.(id);if(!route||route.points.length<2)return null;
 const points=V().coords(id);
 if(points.length<2||points.some(p=>!valid(p)))return null;
 const key=JSON.stringify(points);
 const old=cache.get(id);if(old&&old.key===key)return old;
 const table=[{arc:0,segment:0,u:0}],n=points.length-1;
 let distance=0,prior=points[0];
 for(let i=0;i<n;i++)for(let j=1;j<=12;j++){
  const u=j/12,p=segment(points,i,u).point;
  distance+=norm(sub(p,prior));prior=p;
  table.push({arc:distance,segment:i,u});
 }
 if(distance<EPS)return null;
 const result={key,id,points,table,length:distance};
 if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);
 cache.set(id,result);return result;
}
function sample(id,progress){
 const c=compile(id);if(!c||!Number.isFinite(progress))return null;
 const target=clamp(progress,0,1)*c.length,a=c.table;
 let low=0,high=a.length-1;
 while(high-low>1){const m=(low+high)>>1;if(a[m].arc<target)low=m;else high=m;}
 const p=a[low],q=a[high],fraction=q.arc>p.arc?(target-p.arc)/(q.arc-p.arc):0;
 const seg=p.segment===q.segment?p.segment:q.segment;
 const u=seg===p.segment&&seg===q.segment?p.u+(q.u-p.u)*fraction:
  seg===p.segment?p.u+(1-p.u)*fraction:q.u*fraction;
 const result=segment(c.points,seg,clamp(u,0,1));
 let direction=unit(result.derivative);
 if(!direction){
  const back=segment(c.points,Math.max(0,seg-1),.9).point;
  const forward=segment(c.points,Math.min(c.points.length-2,seg+1),.1).point;
  direction=unit(sub(forward,back))||[-1,0,0];
 }
 return {position:result.point,forward:direction,distance:target,length:c.length,progress:clamp(progress,0,1)};
}
// D07e capture records exact sample times on the same XYZ route model.
function sampleTimed(id,time){
 const route=V()?.get?.(id),c=compile(id);
 if(!c||!route?.points?.length||!Number.isFinite(time))return null;
 const p=route.points;
 if(p.length<2||p[0].at!==0||p.some((x,i)=>!Number.isFinite(x.at)||x.at<0||x.at>12||(i>0&&x.at<=p[i-1].at)))return null;
 const t=clamp(time,0,p[p.length-1].at);
 let i=0;while(i<p.length-2&&p[i+1].at<t)i++;
 const duration=p[i+1].at-p[i].at,u=clamp((t-p[i].at)/duration,0,1);
 const seg=segment(c.points,i,u);
 const forward=unit(seg.derivative)||unit(sub(c.points[i+1],c.points[i]))||[-1,0,0];
 return {position:seg.point,forward,distance:null,length:c.length,progress:t/p[p.length-1].at,capturedAt:t,timed:true};
}
function hasRoute(entry){
 return !!(entry&&entry.followRoute===true&&typeof entry.routeId==='string'&&compile(entry.routeId));
}
function frame(entry,seconds,pivot,raise=0){
 if(!hasRoute(entry)||!valid(pivot)||!Number.isFinite(seconds))return null;
 const duration=Number.isFinite(entry.routeSeconds)?clamp(entry.routeSeconds,1,12):12;
 const start=Number.isFinite(entry.start)?entry.start:0;
 const factor=clamp((seconds-start)/duration,0,1),points=V()?.get?.(entry.routeId)?.points;
 const route=points?.length>1&&points.every(p=>Number.isFinite(p.at))?
   sampleTimed(entry.routeId,factor*points[points.length-1].at)||sample(entry.routeId,factor):sample(entry.routeId,factor);
 if(!route)return null;
 const target=add(route.position,[0,Number.isFinite(raise)?raise:0,0]);
 const direction=route.forward;
 const reference=Math.abs(direction[1])>.95?[0,0,1]:[0,1,0];
 let right=unit(cross(reference,direction));if(!right)right=[0,0,1];
 let up=unit(cross(direction,right));if(!up)up=[0,1,0];
 const orient=entry.turnWithPath!==false;
 const world=q=>{
  const d=sub(q,pivot);
  return orient?add(target,add(mul(direction,-d[0]),add(mul(up,d[1]),mul(right,d[2])))):
    add(target,d);
 };
 return {...route,target,world,duration};
}
function renderPanel(parent,context){
 const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
 const entry=context.entry?.(),routes=V()?.list?.()||[];
 const row=document.createElement('div');row.className='anim-library';parent.append(row);
 const heading=document.createElement('p');heading.className='anim-note';
 heading.textContent=tr('Seuraa piirrettyä reittiä · hahmon sijainti päivittyy samalla 0–12 s aikajanalla.',
  'Follow a drawn route · actor position uses the existing 0–12 s timeline.');parent.append(heading);
 if(!entry){heading.textContent=tr('Valitse ensin animaatiohahmo.', 'Choose an animation actor first.');return;}
 const pick=document.createElement('select');pick.id='astral-route-follow-choice';
 pick.setAttribute('aria-label',tr('Seurattava 3D-reitti','3D route to follow'));
 const empty=new Option(tr('Valitse reitti','Choose route'), '');pick.append(empty);
 for(const [index,r] of routes.entries()){
  if(r.points.length<2)continue;
  const actor=window.AstralAnimationBridge?.resolve?.(r.ownerId);
  pick.append(new Option(tr('Reitti ','Route ')+(index+1)+' · '+(actor?.name||tr('kohde','object')),r.id));
 }
 pick.value=routes.some(x=>x.id===entry.routeId&&x.points.length>=2)?entry.routeId:'';
 pick.onchange=()=>context.change?.({routeId:pick.value||null,followRoute:!!pick.value&&entry.followRoute===true});
 row.append(pick);
 const button=document.createElement('button');button.type='button';
 button.textContent=entry.followRoute&&pick.value?tr('Seuraa ✓','Follow ✓'):tr('Seuraa reittiä','Follow route');
 button.setAttribute('aria-pressed',String(!!entry.followRoute&&!!pick.value));
 button.disabled=!pick.value;
 button.onclick=()=>context.change?.({routeId:pick.value,followRoute:!(entry.followRoute&&pick.value)});
 row.append(button);
 const speedRow=document.createElement('div');speedRow.className='anim-place-row';parent.append(speedRow);
 const label=document.createElement('label');label.textContent=tr('Kesto','Duration');label.htmlFor='astral-route-follow-duration';speedRow.append(label);
 const slider=document.createElement('input');slider.type='range';slider.min='1';slider.max='12';slider.step='.5';
 slider.id='astral-route-follow-duration';slider.value=String(Number.isFinite(entry.routeSeconds)?clamp(entry.routeSeconds,1,12):12);
 slider.disabled=!pick.value;
 const value=document.createElement('output');value.textContent=slider.value+' s';
 slider.oninput=()=>{value.textContent=slider.value+' s';context.change?.({routeSeconds:Number(slider.value)},false)};
 slider.onchange=()=>context.change?.({routeSeconds:Number(slider.value)});
 speedRow.append(slider,value);
 const turn=document.createElement('button');turn.type='button';
 turn.textContent=entry.turnWithPath===false?tr('Suunta: säilytä','Orientation: fixed'):tr('Suunta: kulkusuunta','Orientation: tangent');
 turn.onclick=()=>context.change?.({turnWithPath:entry.turnWithPath===false});
 row.append(turn);
}
window.AstralRouteFollowerD07b=Object.freeze({version:'D07b',compile,sample,hasRoute,frame,renderPanel,
 sampleTimed,cacheSize:()=>cache.size,clearCache:()=>cache.clear()});
})();