/* Astral D16M — native XYZ elevator model and deterministic three-stop controller.
 * The Liitutaulu owns geometry; Astral owns rider/world motion through onFrame.
 */
(()=>{'use strict';
if(window.AstralElevatorD16M)return;
const VERSION='D16M';
const FLOOR_Y=Object.freeze([-0.79,0,0.79]);
const FLOOR_NAMES=Object.freeze(['Kellari','Keskikerros','Yläkerta']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function line(name,points,color='#b9cbd0'){
 return {name,shape:'line',points,edges:points.slice(1).map((_,i)=>[i,i+1]),color};
}
function box(name,cx,cy,cz,w,h,d,color,omitFront=false){
 const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,z0=cz-d/2,z1=cz+d/2;
 const p=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];
 const e=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
 const omitted=new Set(['1:2','2:1','5:6','6:5','1:5','5:1','2:6','6:2']);
 const filtered=omitFront?e.filter(([a,b])=>!omitted.has(a+':'+b)):e;
 return {...line(name,p,color),edges:filtered};
}
function createModel(origin=[0,0,0],options={}){
 if(!finite3(origin))throw new TypeError('Elevator origin must be finite XYZ');
 const width=clamp(Number(options.width)||.58,.42,.8),depth=clamp(Number(options.depth)||.62,.42,.8);
 const height=.66,shaftWidth=width+.20,shaftDepth=depth+.20;
 const shaft=[],cabin=[];
 const add=(list,obj)=>list.push({...obj,points:obj.points.map(p=>p.map((v,i)=>v+origin[i]))});
 // Fixed shaft frame and guides span the cellar, ground and upper floor.
 add(shaft,box('Hissikuilun vasen pystypilari',-shaftWidth/2,0,0,.045,1.92,shaftDepth,'#7896a8'));
 add(shaft,box('Hissikuilun oikea pystypilari',shaftWidth/2,0,0,.045,1.92,shaftDepth,'#7896a8'));
 for(const y of FLOOR_Y){
  add(shaft,line('Kerroskynnys '+y,[[-shaftWidth/2,y,-shaftDepth/2],[shaftWidth/2,y,-shaftDepth/2]],'#e4c78e'));
  add(shaft,line('Kerrosopaste '+y,[[shaftWidth/2+.06,y-.08,-shaftDepth/2],[shaftWidth/2+.06,y+.08,-shaftDepth/2]],'#e4c78e'));
 }
 add(shaft,line('Hissikuilun takatuki',[[-shaftWidth/2,-.96,-shaftDepth/2],[shaftWidth/2,-.96,-shaftDepth/2],[shaftWidth/2,.96,-shaftDepth/2],[-shaftWidth/2,.96,-shaftDepth/2],[-shaftWidth/2,-.96,-shaftDepth/2]],'#91aab5'));
 // The cabin is a separate native XYZ actor, so only it moves.
 add(cabin,box('Hissikorin lattia',0,-height/2,0,width,.035,depth,'#b99b70'));
 add(cabin,box('Hissikorin katto',0,height/2,0,width,.025,depth,'#9bb2bd'));
 add(cabin,box('Hissikorin vasen seinä',-width/2+.012,0,0,.024,height,depth,'#9eb8c2'));
 add(cabin,box('Hissikorin oikea seinä',width/2-.012,0,0,.024,height,depth,'#9eb8c2'));
 add(cabin,box('Hissikorin takaseinä',0,0,-depth/2+.012,width,height,.024,'#7897a9'));
 // Split front doors: each leaf is a separate line group, animated by controller offset.
 add(cabin,line('Hissin vasen liukuovi',[[-width/2+.02,-height/2+.02,depth/2],[0,-height/2+.02,depth/2],[0,height/2-.02,depth/2],[-width/2+.02,height/2-.02,depth/2],[-width/2+.02,-height/2+.02,depth/2]],'#e5d7b6'));
 add(cabin,line('Hissin oikea liukuovi',[[0,-height/2+.02,depth/2],[width/2-.02,-height/2+.02,depth/2],[width/2-.02,height/2-.02,depth/2],[0,height/2-.02,depth/2],[0,-height/2+.02,depth/2]],'#e5d7b6'));
 add(cabin,line('Ohjauspaneeli',[[width/2-.035,.12,depth/2+.012],[width/2-.035,-.12,depth/2+.012]],'#f0cf83'));
 return Object.freeze({shaft:Object.freeze(shaft),cabin:Object.freeze(cabin),floors:FLOOR_Y.slice(),dimensions:{width,height,depth,shaftWidth,shaftDepth}});
}
function createController(options={}){
 const speed=clamp(Number(options.speed)||.62,.2,1.2);
 const doorDuration=.55,dwellDuration=1.0;
 let floor=Number.isInteger(options.startFloor)?clamp(options.startFloor,0,2):1;
 let target=null,state='doors-open',elapsed=0,fromY=FLOOR_Y[floor],cabinY=fromY,door=1;
 let rider=null,sequence=0;
 const onFrame=typeof options.onFrame==='function'?options.onFrame:()=>{};
 const onPrompt=typeof options.onPrompt==='function'?options.onPrompt:()=>{};
 const onArrive=typeof options.onArrive==='function'?options.onArrive:()=>{};
 const ease=t=>t*t*(3-2*t);
 function snapshot(){
  return Object.freeze({version:VERSION,state,floor,targetFloor:target,cabinY,doorOpen:door,
   moving:state==='moving',rider,availableFloors:FLOOR_NAMES.slice()});
 }
 function emit(){onFrame(snapshot());}
 function requestFloor(nextFloor,actorId=null){
  if(!Number.isInteger(nextFloor)||nextFloor<0||nextFloor>2)return {ok:false,reason:'invalid-floor'};
  if(state==='moving'||state==='doors-closing'||state==='doors-opening')return {ok:false,reason:'busy'};
  if(nextFloor===floor)return {ok:true,reason:'already-here',floor};
  target=nextFloor;rider=actorId;
  sequence++;state='doors-closing';elapsed=0;
  emit();return {ok:true,sequence,fromFloor:floor,toFloor:target};
 }
 function call(actorId=null){
  onPrompt(Object.freeze({message:'Mihin kerrokseen haluat mennä?',floors:FLOOR_NAMES.map((name,index)=>({index,name})),actorId}));
  return {ok:true,needsFloor:true};
 }
 function selectFloor(nextFloor,actorId=null){return requestFloor(nextFloor,actorId);}
 function step(dt){
  const delta=clamp(Number(dt)||0,0,.05);
  if(!delta)return snapshot();
  elapsed+=delta;
  if(state==='doors-closing'){
   door=1-ease(clamp(elapsed/doorDuration,0,1));
   if(elapsed>=doorDuration){door=0;state='moving';elapsed=0;fromY=cabinY;}
  }else if(state==='moving'){
   const destination=FLOOR_Y[target],duration=Math.max(.65,Math.abs(destination-fromY)/speed);
   const t=clamp(elapsed/duration,0,1);cabinY=fromY+(destination-fromY)*ease(t);
   if(t>=1){cabinY=destination;floor=target;target=null;state='doors-opening';elapsed=0;}
  }else if(state==='doors-opening'){
   door=ease(clamp(elapsed/doorDuration,0,1));
   if(elapsed>=doorDuration){door=1;state='doors-open';elapsed=0;onArrive(snapshot());}
  }else if(state==='doors-open'&&elapsed>=dwellDuration){elapsed=0;}
  emit();return snapshot();
 }
 function attachRider(actorId){if(typeof actorId!=='string'||!actorId)return false;rider=actorId;emit();return true;}
 function detachRider(){rider=null;emit();}
 return Object.freeze({call,selectFloor,requestFloor,step,attachRider,detachRider,
  status:snapshot,get sequence(){return sequence;}});
}
function insert(options={}){
 const bridge=window.AstralAnimationBridge,model=createModel(options.origin||[0,0,0],options);
 if(!bridge?.insertCharacter)return {ok:false,reason:'native-xyz-bridge-unavailable'};
 const shaft=bridge.insertCharacter(model.shaft,'Taikurin talon hissikuilu');
 if(!shaft?.id)return {ok:false,reason:'shaft-insert-failed'};
 const cabin=bridge.insertCharacter(model.cabin,'Taikurin talon hissikori');
 if(!cabin?.id)return {ok:false,reason:'cabin-insert-failed',shaftId:shaft.id};
 const controller=createController(options);
 return {ok:true,shaftId:shaft.id,cabinId:cabin.id,model,controller};
}
window.AstralElevatorD16M=Object.freeze({version:VERSION,floors:FLOOR_Y.slice(),floorNames:FLOOR_NAMES.slice(),createModel,createController,insert});
})();