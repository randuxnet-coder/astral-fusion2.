/* Astral D08f · Rabbit fright, paw digging and a genuinely open XYZ tunnel.
 * No second canvas, baked strokes, new characters or fabricated flight.
 * Scene progress is derived from the native D08b timeline, including seeks.
 */
(()=>{'use strict';
if(window.AstralRabbitTunnelD08f)return;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const smooth=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
const lerp=(a,b,u)=>a.map((v,i)=>v*(1-u)+b[i]*u);
const round=x=>+x.toFixed(6);
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let tent=null,timeline=null,time=0,last={active:false,phase:'off',progress:0,rabbit:null,grounded:false,opening:0,dragon:false};
function span(data){let start=0;for(const section of data?.sections||[]){
 if(section?.id==='rabbit-tunnel')return{start,end:start+section.duration,duration:section.duration};
 start+=Number.isFinite(section?.duration)?section.duration:0;
}return null;}
function appendAct(data,rabbitId){
 const S=window.AstralSequencerD08b,clean=S?.sanitize?.(data);
 if(!clean||!clean.sections.some(s=>s.id==='arrival'||/lohikäärmeen|dragon/i.test(String(s.name||''))))return clean;
 if(span(clean))return clean;
 const next=S.addSection(clean,tr('7. Jänö säikähtää ja kaivaa tunnelin','7. Rabbit digs a tunnel'),10);
 if(!next||next.sections.length!==clean.sections.length+1)return clean;
 const part=next.sections[next.sections.length-1];part.id='rabbit-tunnel';
 if(typeof rabbitId==='string'&&rabbitId.length)part.events=[{kind:'clip',at:0,targetId:rabbitId,clip:'idle'}];
 return S.sanitize(next);
}
function configure(circus,sections){tent=window.AstralTentD08c1?.cleanTent?.(circus)||null;
 timeline=window.AstralSequencerD08b?.sanitize?.(sections)||null;
 return!!tent&&!!span(timeline);
}
function setFrame(t,entries){time=Number.isFinite(t)?clamp(t,0,120):0;
 const stage=span(timeline),rabbit=entries?.find?.(e=>e?.assetTag==='rabbit'),dragon=entries?.some?.(e=>e?.cityRole==='dragon'||String(e?.id||'').startsWith('dragon:'));
 const active=!!tent&&!!stage&&!!rabbit&&!!dragon&&time>=stage.start;
 const seconds=active?clamp(time-stage.start,0,stage.duration):0;
 const progress=stage?smooth((seconds-3.2)/3):0;
 let phase='off';if(active){phase=seconds<1.1?'startle':seconds<3.2?'run':seconds<6.2?'dig':seconds<8.5?'descend':'underground';}
 last={active,phase,progress,rabbit:rabbit?.id||null,grounded:false,opening:active?progress*.165:0,
  dragon:!!dragon,seconds,stageStart:stage?.start??null,stageEnd:stage?.end??null};
 window.AstralExcavationD14E?.update?.();return status();
}
function status(){return {...last};}
function mouth(data=tent){if(!data)return null;
 // Outside the actual doorway: the rabbit never tunnels through intact canvas.
 const x=data.center[0]-.12,z=data.center[2]+data.radius*1.34;
 const y=window.AstralTerrainD14B?.sample?.(x,z);
 return [x,Number.isFinite(y)?y:data.center[1],z].map(round);
}
function center(parts){let n=0,c=[0,0,0];for(const p of parts||[])for(const q of p.points||[]){if(!finite(q))continue;n++;for(let i=0;i<3;i++)c[i]+=q[i];}
 return n?c.map(x=>x/n):null;}
function lowest(parts){const q=(parts||[]).flatMap(p=>p.points||[]).filter(finite);return q.length?Math.min(...q.map(p=>p[1])):null;}
function shift(parts,v){for(const part of parts)part.points=part.points.map(q=>q.map((n,i)=>round(n+v[i])));}
function transformRabbit(parts,stageSeconds){
 const m=mouth(),c=center(parts),low=lowest(parts);if(!m||!c||low===null)return{ok:false};
 const t=stageSeconds,travel=smooth((t-1.1)/2.1),sink=smooth((t-6.2)/2.2),crawl=smooth((t-7.25)/2.2);
 // The source scene's current frame center is the starting point at each seek.
 // Travel remains horizontal until the hole has opened; never use fly/cityflight.
 const target=lerp(c,[m[0],c[1],m[2]],travel);
 target[0]+=crawl*.35;
 const tinyHop=t<1.1?.042*Math.max(0,Math.sin(Math.PI*t/1.1)):0;
 const drop=sink*.38,dy=m[1]-low+tinyHop-drop;
 shift(parts,[target[0]-c[0],dy,target[2]-c[2]]);
 // Ears flatten in alarm; forepaws dig alternately without moving the whole actor upward.
 const fear=smooth(t/.32)*(1-smooth((t-2.5)/.7));
 const digging=smooth((t-3.2)/.25)*(1-smooth((t-6.2)/.8));
 for(const part of parts){const name=String(part.name||'');
  if(/korva|ear/i.test(name)&&fear)part.points=part.points.map(q=>[q[0],round(q[1]-.085*fear),q[2]]);
  if(/käsi|arm|tassu|foot/i.test(name)&&digging){const side=/vasen|left/i.test(name)?1:-1,beat=Math.sin(t*17+side*2.1);
   part.points=part.points.map(q=>[round(q[0]+digging*.018*beat),round(q[1]+digging*.023*Math.max(0,beat)),round(q[2]+digging*.016*Math.abs(beat))]);}
  if(/pää|head/i.test(name)&&digging)part.points=part.points.map(q=>[q[0],round(q[1]-.026*digging),q[2]]);
 }
 return{ok:true,phase:last.phase,sink:drop,travel,grounded:drop<=1e-5&&tinyHop<1e-5};
}
function applyRabbit(entries,getParts,seconds){
 if(!tent||!span(timeline)||!Number.isFinite(seconds)||!Array.isArray(entries)||typeof getParts!=='function')return{ok:false,reason:'scene'};
 setFrame(seconds,entries);
 if(!last.active)return{ok:false,reason:'inactive'};
 const rabbit=entries.find(e=>e?.assetTag==='rabbit');if(!rabbit)return{ok:false,reason:'rabbit'};
 // The show only resumes independent movement once the scripted hat attachment is released.
 if(rabbit.attachment)return{ok:false,reason:'attached'};
 const parts=getParts(rabbit.id);if(!Array.isArray(parts)||!parts.length)return{ok:false,reason:'geometry'};
 const result=transformRabbit(parts,last.seconds);last.grounded=result.grounded;
 return{...result,opening:last.opening,partCount:parts.length};
}
function triangle(a,b,c,col){return{v:[a,b,c],c:col};}
function ringPoint(m,r,angle,y=m[1]){return[round(m[0]+r*Math.cos(angle)),round(y),round(m[2]+r*Math.sin(angle))];}
function polygons(){
 if(!tent||!span(timeline))return[];
 const m=mouth(),rad=last.opening,progress=last.progress,faces=[],N=20;
 const earth=[.31,.22,.14],border=[.39,.27,.16],dark=[.105,.065,.045],inner=[.24,.15,.085];
 const width=.43,base=m[1];
 // True surface mesh: the center cap is absent when the opening exists.
 for(let i=0;i<N;i++){
  const a=TAU*i/N,b=TAU*(i+1)/N;
  const outer1=ringPoint(m,width,a),outer2=ringPoint(m,width,b);
  const inner1=ringPoint(m,rad,a),inner2=ringPoint(m,rad,b);
  faces.push(triangle(inner1,outer1,outer2,earth),triangle(inner1,outer2,inner2,earth));
  if(rad>1e-4){
   const rim1=ringPoint(m,rad+.027,a),rim2=ringPoint(m,rad+.027,b);
   faces.push(triangle(inner1,rim1,rim2,border),triangle(inner1,rim2,inner2,border));
   const depth=.38*progress;
   const below1=ringPoint(m,rad,a,base-depth),below2=ringPoint(m,rad,b,base-depth);
   faces.push(triangle(inner1,inner2,below2,inner),triangle(inner1,below2,below1,inner));
  }
 }
 // Horizontal, curved buried tube, with two open ends and no fake opaque face over the entrance.
 if(progress>.48){const length=.50*smooth((progress-.48)/.52),radius=Math.max(.04,rad*.89),segments=4,steps=12;
  for(let j=0;j<segments;j++){const u=j/segments,v=(j+1)/segments;
   const cy=base-.38*progress+radius*.45;
   const p=[m[0]+length*u,cy,m[2]],q=[m[0]+length*v,cy,m[2]];
   for(let k=0;k<steps;k++){const a=TAU*k/steps,b=TAU*(k+1)/steps;
    const point=(c,t)=>[round(c[0]),round(c[1]+radius*Math.cos(t)),round(c[2]+radius*Math.sin(t))];
    const A=point(p,a),B=point(p,b),C=point(q,a),D=point(q,b);
    faces.push(triangle(A,B,D,dark),triangle(A,D,C,dark));
   }
  }
 }
 // D14e: show the conservatively accounted excavated material in ONE spoil pile.
 faces.push(...(window.AstralExcavationD14E?.polygons?.()||[]));
 // Flying dirt is an ephemeral geometric effect, not a new flying rabbit object.
 if(last.phase==='dig')for(let i=0;i<8;i++){const phase=time*8+i*2.13,d=.13+.1*Math.abs(Math.sin(phase)),a=phase*2;
  const x=m[0]+d*Math.cos(a),z=m[2]+d*Math.sin(a),y=base+.018+.07*Math.abs(Math.sin(phase));
  faces.push(triangle([x,y,z],[x+.018,y+.014,z],[x,y+.004,z+.018],border));
 }
 return faces;
}
function render(parent,ctx){
 const detail=document.createElement('details');detail.className='anim-roles';
 const summary=document.createElement('summary');summary.textContent=tr('🐇 Jänön tunnelitemppu','🐇 Rabbit tunnel trick');detail.append(summary);
 const note=document.createElement('p');note.className='anim-note';
 note.textContent=tr('Lohikäärme säikäyttää jänön. Jänö juoksee, kuopii etutassuilla ja kaivaa maahan avoimen 3D-tunnelin. Ei lentoa.',
 'The dragon startles the rabbit. It runs, digs with its paws and makes a real open 3D tunnel. No flying.');detail.append(note);
 const button=document.createElement('button');button.type='button';button.textContent=tr('＋ Lisää tunnelitemppu esitykseen','＋ Add tunnel act to show');button.onclick=()=>ctx.add?.();detail.append(button);
 const info=document.createElement('p');info.className='anim-note';
 info.textContent=span(timeline)?tr('Tunnelijakso on aikajanalla. Kelaa 40–50 sekuntiin.','Tunnel act is on the timeline. Seek 40–50 seconds.'):
 tr('Lisää temppu valmiin sirkusesityksen perään.','Add the act after the existing circus show.');detail.append(info);
 window.AstralExcavationD14E?.render?.(detail);
 parent.append(detail);
}
window.AstralRabbitTunnelD08f=Object.freeze({version:'D08f',span,appendAct,configure,setFrame,status,mouth,applyRabbit,polygons,render});
})();