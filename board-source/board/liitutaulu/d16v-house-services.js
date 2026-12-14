/* Astral D16V — editable native XYZ house services for the Wizard house.
   Conceptual game model only: no real electrical/plumbing sizing or certification. */
(()=>{'use strict';
if(window.AstralHouseServicesD16V)return;
const VERSION='D16V';
const line=(name,points,color)=>({name,shape:'line',points,edges:points.slice(1).map((_,i)=>[i,i+1]),color});
const clone=p=>p.map(v=>v.slice());
function createPlan(){
 const power=[],water=[],waste=[],storm=[],foundation=[];
 // House coordinates follow D16J: three floor elevations -0.79 / 0 / +0.79.
 // Technical cabinet and service entry stay outside the elevator's central opening.
 power.push(line('Sähkökeskus → nousukanava',[[-1.72,-.70,-1.02],[-1.42,-.70,-1.02],[-1.42,.90,-1.02]],'#f2c14e'));
 power.push(line('Kellarin valaistus ja pistorasiat',[[-1.42,-.70,-1.02],[-1.80,-.70,-.55],[-1.80,-.70,.30]],'#f2c14e'));
 power.push(line('Keskikerroksen ryhmä',[[-1.42,.02,-1.02],[-1.75,.02,-.65],[-1.75,.02,.20]],'#f2c14e'));
 power.push(line('Yläkerran ryhmä',[[-1.42,.81,-1.02],[-1.72,.81,-.65],[-1.72,.81,.20]],'#f2c14e'));
 power.push(line('Hissin oma syöttö ja ohjaus',[[-1.42,-.70,-1.02],[-.92,-.70,-1.02],[-.92,.88,-1.02]],'#ff9f43'));
 power.push(line('Hissin liikkuva kaapeli — mallinnettu reitti',[[-.92,-.70,-1.02],[-.78,-.70,-.50],[-.78,.80,-.50]],'#ff9f43'));
 power.push(line('Hälytys ja turvavalaistus',[[-1.42,-.70,-1.02],[-.55,-.70,-1.30],[-.55,.82,-1.30]],'#ffe08a'));
 // Cold and hot water rise from cellar utility equipment; distribution is pressure-fed.
 water.push(line('Kylmävesi — tulovesi ja sulku',[[-1.85,-.76,.82],[-1.05,-.76,.82],[-.78,-.76,.82]],'#4aa3df'));
 water.push(line('Kylmävesinousu',[[-.78,-.76,.82],[-.78,.86,.82]],'#4aa3df'));
 water.push(line('Lämminvesinousu varaajalta',[[-1.45,-.70,.62],[-.55,-.70,.62],[-.55,.84,.62]],'#e76f51'));
 water.push(line('Keittiön kylmävesi',[[-.78,.02,.82],[-.42,.02,.25],[-.20,.02,-.70]],'#4aa3df'));
 water.push(line('Keittiön lämminvesi',[[-.55,.02,.62],[-.35,.02,.10],[-.12,.02,-.70]],'#e76f51'));
 water.push(line('Keskikerroksen WC ja pesuallas',[[-.78,.02,.82],[-.18,.02,.82],[.08,.02,.72]],'#4aa3df'));
 water.push(line('Yläkerran WC ja pesuallas',[[-.78,.81,.82],[.20,.81,.82],[1.18,.81,.72]],'#4aa3df'));
 water.push(line('Saunan ja pesutilan vesipisteet',[[-.78,-.70,.82],[-1.20,-.70,.40],[-1.20,-.70,-.62]],'#4aa3df'));
 // Waste branches are oriented from fixture toward the stack. Every branch drops 2 cm
 // across its horizontal run; the main stack then falls to the cellar outlet.
 const stackX=.72,stackZ=.78;
 const branches=[
  ['Keittiön jätevesi',[[-.20,.015,-.70],[.18,-.005,.02],[stackX,-.025,stackZ]]],
  ['Keskikerroksen WC ja pesuallas',[[.08,.015,.72],[.42,-.005,.75],[stackX,-.025,stackZ]]],
  ['Yläkerran WC ja pesuallas',[[1.18,.805,.72],[.95,.785,.75],[stackX,.765,stackZ]]],
  ['Kellarin pesutila',[[-1.20,-.775,.40],[-.30,-.795,.62],[stackX,-.815,stackZ]]],
  ['Saunan lattiakaivo',[[1.18,-.775,-.62],[.90,-.795,.10],[stackX,-.815,stackZ]]]
 ];
 for(const [name,pts] of branches)waste.push(line(name,pts,'#8d99ae'));
 waste.push(line('Jätevesien tuuletettu pääviemärinousu',[[stackX,.84,stackZ],[stackX,-1.05,stackZ]],'#7b8794'));
 waste.push(line('Pääviemäri → tarkastuskaivo',[ [stackX,-1.05,stackZ],[.72,-1.10,1.20],[1.45,-1.12,1.35] ],'#7b8794'));
 // Roof water has its own downpipe and outlet, never joined to foul sewer.
 storm.push(line('Katon sadevesikouru',[[-2.05,1.58,-1.35],[0,1.54,-1.35],[2.05,1.50,-1.35]],'#56b4a9'));
 storm.push(line('Sadevesisyöksy',[ [2.05,1.58,-1.35],[2.05,-1.15,-1.35] ],'#56b4a9'));
 storm.push(line('Sadevesi → sadevesikaivo',[ [2.05,-1.15,-1.35],[2.18,-1.18,-1.52] ],'#56b4a9'));
 // Perimeter drain sits below the cellar floor and falls toward a separate inspection/sump point.
 foundation.push(line('Salaoja · pohjoinen sivu',[[-2.12,-1.30,-1.35],[2.12,-1.34,-1.35]],'#b08d57'));
 foundation.push(line('Salaoja · itäsivu',[[2.12,-1.34,-1.35],[2.12,-1.37,1.35]],'#b08d57'));
 foundation.push(line('Salaoja · eteläsivu',[[2.12,-1.37,1.35],[-2.12,-1.40,1.35]],'#b08d57'));
 foundation.push(line('Salaoja · länsisivu',[[-2.12,-1.40,1.35],[-2.12,-1.43,-1.35]],'#b08d57'));
 foundation.push(line('Salaoja → tarkastus-/kokoojakaivo',[[-2.12,-1.43,-1.35],[-1.55,-1.46,-1.48]],'#b08d57'));
 return Object.freeze({version:VERSION,groups:Object.freeze([
  {key:'sähköt',label:'Sähköt ja hissin kaapelointi',parts:power},
  {key:'käyttövesi',label:'Kylmä- ja lämminvesi',parts:water},
  {key:'jätevesi',label:'Jätevesiviemärit',parts:waste},
  {key:'sadevesi',label:'Kattosadevedet',parts:storm},
  {key:'salaojat',label:'Salaojitus',parts:foundation}
 ])});
}
function validateFlow(plan=createPlan()){
 const checks=[];
 for(const group of plan.groups.filter(g=>['jätevesi','sadevesi','salaojat'].includes(g.key))){
  for(const part of group.parts){
   const pts=part.points;
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    const horizontal=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(horizontal>.0001){
     const drop=a[1]-b[1];
     checks.push({pipe:part.name,from:a,to:b,drop,horizontal,grade:drop/horizontal,ok:drop>0});
    } else if(b[1]>a[1]+1e-8) checks.push({pipe:part.name,drop:a[1]-b[1],horizontal,grade:0,ok:false});
   }
  }
 }
 return {ok:checks.every(x=>x.ok),checks,failed:checks.filter(x=>!x.ok)};
}
function insert(options={}){
 const B=window.AstralAnimationBridge;
 if(!B?.insertCharacter)return {ok:false,reason:'native-xyz-bridge-unavailable'};
 const key='astral.d16v.services.v1';
 let saved;try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
 const plan=createPlan(),created=[],errors=[];
 for(const group of plan.groups){
  if(saved?.ids?.[group.key]&&B.resolve?.(saved.ids[group.key])){created.push({key:group.key,id:saved.ids[group.key],reused:true});continue;}
  const result=B.insertCharacter(group.parts,group.label);
  if(result?.id)created.push({key:group.key,id:result.id});
  else errors.push(group.key+':insert-failed');
 }
 try{localStorage.setItem(key,JSON.stringify({version:VERSION,ids:Object.fromEntries(created.map(x=>[x.key,x.id])),at:Date.now()}))}catch(_){}
 const flow=validateFlow(plan);
 return {ok:errors.length===0&&flow.ok,version:VERSION,created,errors,flow};
}
window.AstralHouseServicesD16V=Object.freeze({version:VERSION,createPlan,validateFlow,insert});
})();