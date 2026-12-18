/* Astral D08a — reusable 3D object socket attachments and safe model scale.
   Attached children retain one original XYZ actor and one scene animation track.
   Every animated frame begins from the original scene geometry; nothing is baked. */
(()=>{'use strict';
if(window.AstralAttachmentD08a)return;
const MAX_SCALE=2.5,MIN_SCALE=.25,MAX_CHAIN_DEPTH=12;
const actorLimit=()=>window.AstralAnimationBridge?.previewActorCapacity||12;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const copy=p=>p.map(x=>x.slice());
const short=x=>typeof x==='string'&&x.length>0&&x.length<=210;
function cleanScale(value){return Number.isFinite(value)?Math.round(clamp(value,MIN_SCALE,MAX_SCALE)*100)/100:1;}
function cleanAttachment(value,self=''){
 if(!value||typeof value!=='object'||!short(value.parentId)||!short(value.socketId)||value.parentId===self)return null;
 if(!['hold','inside'].includes(value.mode))return null;
 const raw=finitePoint(value.offset)?value.offset:[0,0,0];
 return {parentId:value.parentId,socketId:value.socketId,mode:value.mode,
   offset:raw.map(n=>Math.round(clamp(n,-2,2)*1000)/1000)};
}
function validParts(parts){return Array.isArray(parts)&&parts.length<=200&&parts.every(p=>p&&Array.isArray(p.points)&&p.points.length>0&&p.points.every(finitePoint));}
function center(parts){
 let n=0;const sum=[0,0,0];
 for(const part of parts)for(const point of part.points){n++;for(let j=0;j<3;j++)sum[j]+=point[j];}
 return n?sum.map(v=>v/n):null;
}
function partCenter(part){return center([part]);}
function getSocket(parts,id){
 if(!validParts(parts)||!short(id))return null;
 const found=parts.find(p=>p.sourceId===id);return found?partCenter(found):null;
}
function getSocketCandidates(parts){
 if(!validParts(parts))return [];
 return parts.slice(0,90).filter(p=>short(p.sourceId)).map(p=>({id:p.sourceId,name:String(p.name||p.sourceId).slice(0,70)}));
}
function createsCycle(child,parent,entries){
 if(child===parent)return true;
 const byId=new Map(entries.map(e=>[e.id,e]));
 let current=parent;const seen=new Set([child]);
 for(let i=0;i<=MAX_CHAIN_DEPTH;i++){
  if(seen.has(current))return true;
  seen.add(current);const next=cleanAttachment(byId.get(current)?.attachment,current)?.parentId;
  if(!next)return false;
  current=next;
 }
 return true;
}
// A generic, actor-agnostic and order-independent scene transform; operates only on frame copies.
function apply(entries,getParts){
 if(!Array.isArray(entries)||entries.length>actorLimit()||typeof getParts!=='function')return {ok:false,reason:'bounds'};
 const registry=new Map();
 for(const e of entries){if(!short(e?.id)||registry.has(e.id))return {ok:false,reason:'actors'};registry.set(e.id,e);}
 const partMap=new Map();
 for(const e of entries){
  const parts=getParts(e.id);
  if(!validParts(parts))return {ok:false,reason:'parts'};
  partMap.set(e.id,parts);
 }
 let scaled=0,attached=0,hidden=0,skipped=0;
 for(const e of entries){
  const scale=cleanScale(e.scale);
  if(scale===1)continue;
  const parts=partMap.get(e.id),pivot=center(parts);
  if(!pivot)continue;
  for(const p of parts)p.points=p.points.map(q=>q.map((n,i)=>pivot[i]+(n-pivot[i])*scale));
  scaled++;
 }
 const visited=new Set(),walking=new Set();
 function visit(id,depth=0){
  if(visited.has(id))return true;
  if(walking.has(id)||depth>MAX_CHAIN_DEPTH)return false;
  const entry=registry.get(id);if(!entry)return false;
  walking.add(id);
  const a=cleanAttachment(entry.attachment,id);
  let ok=true;
  if(a){
   const parent=registry.get(a.parentId);
   if(!parent||!visit(parent.id,depth+1))ok=false;
   else{
    const target=getSocket(partMap.get(a.parentId),a.socketId),parts=partMap.get(id),origin=center(parts);
    if(target&&origin){
     const point=target.map((n,i)=>n+a.offset[i]);
     if(point.every(n=>Number.isFinite(n)&&Math.abs(n)<40)){
      for(const part of parts)part.points=part.points.map(v=>a.mode==='inside'?point.slice():v.map((n,i)=>n+point[i]-origin[i]));
      attached++;if(a.mode==='inside')hidden++;
     }else ok=false;
    }else ok=false;
   }
   if(!ok)skipped++;
  }
  walking.delete(id);visited.add(id);return ok;
 }
 for(const entry of entries)visit(entry.id);
 return {ok:true,scaled,attached,hidden,skipped};
}
// 3D model authors use the very same native XYZ point/edge objects as other imported actors.
function ring(center,radius,axes='xz',n=12){
 const p=[];for(let i=0;i<n;i++){const t=i*2*Math.PI/n,c=Math.cos(t)*radius,s=Math.sin(t)*radius;
  p.push(axes==='xz'?[center[0]+c,center[1],center[2]+s]:axes==='xy'?[center[0]+c,center[1]+s,center[2]]:[center[0],center[1]+c,center[2]+s]);}
 return p;
}
function line(name,pts,color='#f1e7d1',width=.012){
 return{name,points:copy(pts),edges:pts.slice(1).map((_,i)=>[i,i+1]),shape:'line',width,color};
}
function oval(name,c,r,color='#efdfcf'){
 const pts=[],edges=[],N=12;
 for(let k=0;k<3;k++){
  let start=pts.length;
  for(let i=0;i<N;i++){const a=i*Math.PI*2/N,cs=Math.cos(a),sn=Math.sin(a);
   const p=k===0?[c[0]+r[0]*cs,c[1]+r[1]*sn,c[2]]:k===1?[c[0]+r[0]*cs,c[1],c[2]+r[2]*sn]:[c[0],c[1]+r[1]*cs,c[2]+r[2]*sn];pts.push(p);
  }
  for(let i=0;i<N;i++)edges.push([start+i,start+(i+1)%N]);
 }
 return{name,points:pts,edges,shape:'sphere',color,width:.008};
}
function magician(){
 const robe='#633ca0',light='#f7d6bc',dark='#271938',glove='#ffe5cb',pants='#312d48',boots='#3e343b';
 // Cloak (viitta) after Kit's magician avatar: deep purple velvet, gold trim
 // and sun motifs on the shoulders, fastened at the chest with a gold chain
 // and blue gems. The avatar's robe is the same purple; the cloak is a
 // deeper shade so it reads as a separate layer over the frock coat.
 // V1.2: the V1.1 cloak did not read as a cloak in the browser (back was
 // one uniform violet coat, suns read as small flat epaulettes, gold hem
 // invisible). So the cloak is now much darker (#2a1650 vs robe #633ca0),
 // the drape is wider/longer and hangs further behind the torso, the suns
 // moved onto the back of the drape as large discs with long rays, and
 // the hem is a thick gold band at the drape's bottom edge.
 const cloak='#2a1650',gold='#e7bd6b',gem='#2f6fb2';
 return [
 // Torso: shaped in four volumes instead of one robe ball — chest, shoulders,
 // waist and hips. 'Taikurin vartalo' stays the D16ZB/D16V anchor (36 points).
 oval('Taikurin vartalo',[0,.82,0],[.27,.45,.21],robe),
 oval('Taikurin rinta',[0,1.04,0],[.235,.15,.225],robe),
 oval('Taikurin hartiat',[0,1.15,0],[.295,.085,.185],robe),
 oval('Taikurin vyötärö',[0,.68,0],[.235,.11,.185],robe),
 oval('Taikurin lantio',[0,.47,0],[.25,.12,.19],robe),
 // Neck, smaller head and a chin — head is ~21% of the ~1.7 height now.
 // The collar is a thin band at the neck base now (it used to be a wide
 // disc up to y 1.34 that swallowed the neck): a skin band shows between
 // the collar top (1.27) and the chin (1.30) from the front.
 oval('Taikurin kaula',[0,1.325,0],[.08,.08,.07],light),
 oval('Taikurin pää',[0,1.51,0],[.155,.18,.145],light),
 oval('Taikurin nenä',[0,1.49,.145],[.04,.055,.04],light),
 oval('Taikurin leuka',[0,1.345,.08],[.08,.045,.06],light),
 oval('Taikurin kaulus',[0,1.235,0],[.17,.035,.15],dark),
 // Cloak: back drape from the shoulders to the hips, shoulder wings over
 // the upper arms, gold hem, gold suns on the back of the drape, and a gold
 // chain across the chest with blue gems. Torso-fixed like the lapels; the
 // pose system moves the arms/head, the cloak stays with the torso.
 // Drape centre z -0.20, half-depth 0.13: its back surface is at z -0.33
 // at the centre line, well clear of the torso back (z -0.21), so the
 // dark drape stands off the coat instead of merging into it. The suns
 // sit on that back surface (x ±0.19: surface z -0.31), facing backwards.
 oval('Taikurin viitta selkä',[0,.88,-.20],[.38,.42,.13],cloak),
 oval('Taikurin viitta hartia oikea',[.32,1.17,-.06],[.17,.08,.16],cloak),
 oval('Taikurin viitta hartia vasen',[-.32,1.17,-.06],[.17,.08,.16],cloak),
 oval('Taikurin viitta helma',[0,.50,-.20],[.30,.035,.08],gold),
 oval('Taikurin viitta aurinko oikea',[.19,1.02,-.315],[.085,.085,.015],gold),
 oval('Taikurin viitta aurinko vasen',[-.19,1.02,-.315],[.085,.085,.015],gold),
 line('Taikurin viitta auringonsäteet oikea',[[.35,1.02,-.33],[.19,1.02,-.33],[.19,1.02,-.33],[.19,1.18,-.33],[.19,1.02,-.33],[.03,1.02,-.33],[.19,1.02,-.33],[.19,.86,-.33],[.19,1.02,-.33],[.30,1.13,-.33],[.19,1.02,-.33],[.08,1.13,-.33],[.19,1.02,-.33],[.30,.91,-.33],[.19,1.02,-.33],[.08,.91,-.33]],gold,.012),
 line('Taikurin viitta auringonsäteet vasen',[[-.03,1.02,-.33],[-.19,1.02,-.33],[-.19,1.02,-.33],[-.19,1.18,-.33],[-.19,1.02,-.33],[-.35,1.02,-.33],[-.19,1.02,-.33],[-.19,.86,-.33],[-.19,1.02,-.33],[-.08,1.13,-.33],[-.19,1.02,-.33],[-.30,1.13,-.33],[-.19,1.02,-.33],[-.08,.91,-.33],[-.19,1.02,-.33],[-.30,.91,-.33]],gold,.012),
 line('Taikurin viitta ketju',[[-.20,1.11,.10],[-.15,1.10,.16],[-.08,1.095,.20],[0,1.095,.215],[.08,1.095,.20],[.15,1.10,.16],[.20,1.11,.10]],gold,.012),
 oval('Taikurin viitta solki oikea',[.20,1.11,.11],[.03,.035,.02],gem),
 oval('Taikurin viitta solki vasen',[-.20,1.11,.11],[.03,.035,.02],gem),
 oval('Taikurin viitta soljen kehys',[0,1.10,.215],[.05,.055,.015],gold),
 oval('Taikurin viitta solki keskellä',[0,1.10,.22],[.035,.04,.02],gem),
 // Arms: volumetric upper arm + elbow ball + forearm; palms unchanged
 // (D16W fingers and D16ZB cuffs derive from the palm centres).
 oval('Oikea olkavarsi',[.36,1.08,.01],[.095,.125,.075],robe),
 oval('Oikea kyynärpää',[.45,.98,.01],[.07,.07,.07],robe),
 oval('Oikea kyynärvarsi',[.555,.945,.05],[.115,.06,.065],robe),
 oval('Oikea kämmen',[.66,.91,.10],[.09,.10,.08],glove),
 oval('Vasen olkavarsi',[-.36,1.08,.01],[.095,.125,.075],robe),
 oval('Vasen kyynärpää',[-.45,.98,.01],[.07,.07,.07],robe),
 oval('Vasen kyynärvarsi',[-.555,.945,.05],[.115,.06,.065],robe),
 oval('Vasen kämmen',[-.66,.91,.10],[.09,.10,.08],glove),
 // Legs: thigh + calf with a knee, in costume-pants colour (D16ZB C.pants).
 // The 'jalka' lines stay as the pose skeleton: the human-joint system
 // (human-joints01d6, rider-pose01d4, rider-contact01d5) bends the leg by
 // inserting a knee point into this 2-point line. The lines hide inside
 // the thigh/calf volumes in the standing pose.
 line('Oikea jalka',[[.16,.48,0],[.17,.05,0]],pants),
 line('Vasen jalka',[[-.16,.48,0],[-.17,.05,0]],pants),
 oval('Oikea reisi',[.165,.33,0],[.085,.15,.085],pants),
 oval('Oikea sääri',[.17,.11,0],[.075,.10,.075],pants),
 oval('Vasen reisi',[-.165,.33,0],[.085,.15,.085],pants),
 oval('Vasen sääri',[-.17,.11,0],[.075,.10,.075],pants),
 oval('Oikea kenkä',[.18,.06,.10],[.12,.065,.20],boots),
 oval('Vasen kenkä',[-.18,.06,.10],[.12,.065,.20],boots),
 // Wand rests at the waist by default (playable character): tucked
 // diagonally across the belt front. The D16V 'wave' gesture draws it
 // into the right hand for the interaction wave.
 line('Taikurin sauva',[[-.32,.74,.23],[.32,.92,.23]],'#f7cf77',.012)
 ];
}
function hat(){
 const black='#212e43',band='#9d3049',inner='#4a233f';
 return [
 line('Hatun lieri',ring([0,.06,0],.23),'#273245',.016),
 line('Hatun reuna',ring([0,.32,0],.145),'#273245',.014),
 line('Hatun sisus',ring([0,.27,0],.045),inner,.009),
 line('Hatun kruunu',ring([0,.14,0],.145),black,.013),
 line('Hatun nauha',ring([0,.12,0],.151),band,.017),
 ...[0,Math.PI*.5,Math.PI,Math.PI*1.5].map((a,i)=>line('Hatun kylki '+(i+1),[[.145*Math.cos(a),.065,.145*Math.sin(a)],[.145*Math.cos(a),.32,.145*Math.sin(a)]],black,.012))
 ];
}
function dimensions(parts){
 if(!validParts(parts))return null;
 const box=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
 for(const part of parts)for(const p of part.points)for(let i=0;i<3;i++){box[0][i]=Math.min(box[0][i],p[i]);box[1][i]=Math.max(box[1][i],p[i]);}
 return box[0].map((n,i)=>+(box[1][i]-n).toFixed(3));
}
const make=(tag,label)=>{const el=document.createElement(tag);if(label)el.textContent=label;return el};
const button=(fi,en,fn)=>{const n=make('button',tr(fi,en));n.type='button';n.onclick=fn;return n};
const steps=[
  ['hatHead','🎩 Hattu päähän','🎩 Hat on head'],
  ['hatDrop','⬇ Pudota hattu','⬇ Drop hat'],
  ['hatHand','1. Hattu käteen','1. Pick up hat'],
  ['rabbitHand','2. Pupu käteen','2. Pick up rabbit'],
  ['rabbitHat','3. Pupu hattuun','3. Rabbit into hat'],
  ['rabbitOut','4. Ota pupu hatusta','4. Pull rabbit from hat'],
  ['release','5. Laske pupu','5. Put rabbit down']];
function render(parent,ctx){
 const title=make('strong',tr('🎩 Taikurin kiinnitykset','🎩 Magician attachments'));parent.append(title);
 const tip=make('p',tr('Pupu ja hattu pysyvät omina XYZ-objekteinaan. Liitä, piilota ja irrota samalla kohtauksella.',
 'Rabbit and hat remain distinct XYZ objects. Attach, conceal and release them in one scene.'));tip.className='anim-note';parent.append(tip);
 const first=make('div');first.className='astral-play-row';parent.append(first);
 first.append(button('＋ Taikuri, hattu ja pupu','＋ Magician, hat and rabbit',()=>ctx.create?.()));
 const staged=ctx.demo?.()||{},active=!!(staged.magician&&staged.hat&&staged.rabbit);
 const actions=make('div');actions.className='astral-play-row';parent.append(actions);
 for(const spec of steps){
  const b=button(spec[1],spec[2],()=>ctx.step?.(spec[0]));b.disabled=!active;actions.append(b);
 }
 const msg=make('p',tr('Nämä painikkeet muuttavat tämänhetkisen kiinnityksen. Pitkä näytös ja ajastetut siirtymät lisätään myöhemmin.',
  'These buttons change the current attachment. Long shows and timed transitions come later.'));msg.className='anim-note';parent.append(msg);
 const d=make('details');const summary=make('summary',tr('Tarkat liitokset ja mittakaava','Precise attachments and scale'));d.append(summary);
 const entries=ctx.entries?.()||[],current=ctx.entry?.();
 if(!current){d.append(make('p',tr('Lisää ja valitse ensin objekti.','Add and select an object first.')));parent.append(d);return;}
 const pick=make('select');pick.setAttribute('aria-label',tr('Valitse liitettävä objekti','Object to attach'));
 for(const e of entries)pick.append(new Option(ctx.name?.(e.id)||e.id,e.id));pick.value=current.id;
 d.append(pick);
 const label=make('label',tr('Koko (suhteellinen)', 'Size (relative)'));
 const scale=make('input');scale.type='range';scale.min=String(MIN_SCALE);scale.max=String(MAX_SCALE);scale.step='.05';scale.value=String(cleanScale(current.scale));
 const scaleValue=make('output',scale.value+'×');scale.oninput=()=>{scaleValue.textContent=scale.value+'×';};
 scale.onchange=()=>ctx.scale?.(pick.value,Number(scale.value));label.append(scale,scaleValue);d.append(label);
 pick.onchange=()=>{const e=entries.find(e=>e.id===pick.value);scale.value=String(cleanScale(e?.scale));scaleValue.textContent=scale.value+'×';parentSelect.replaceChildren();for(const actor of entries)if(actor.id!==pick.value)parentSelect.append(new Option(ctx.name?.(actor.id)||actor.id,actor.id));reloadSocket();};
 const linkLabel=make('p',tr('Kiinnitä kohde toiseen objektiin','Attach object to another object'));linkLabel.className='anim-note';d.append(linkLabel);
 const parentSelect=make('select');parentSelect.setAttribute('aria-label',tr('Kantava objekti','Parent object'));
 for(const actor of entries)if(actor.id!==current.id)parentSelect.append(new Option(ctx.name?.(actor.id)||actor.id,actor.id));
 const socketSelect=make('select');socketSelect.setAttribute('aria-label',tr('Kiinnityspiste','Socket'));
 function reloadSocket(){socketSelect.replaceChildren();for(const socket of ctx.sockets?.(parentSelect.value)||[])socketSelect.append(new Option(socket.name,socket.id));}
 parentSelect.onchange=reloadSocket;reloadSocket();
 const mode=make('select');mode.append(new Option(tr('Näkyvä','Visible'),'hold'),new Option(tr('Piilossa sisällä','Concealed inside'),'inside'));
 d.append(parentSelect,socketSelect,mode);
 const attach=button('Kiinnitä','Attach',()=>ctx.attach?.(pick.value,parentSelect.value,socketSelect.value,mode.value));
 const detach=button('Irrota','Detach',()=>ctx.detach?.(pick.value));d.append(attach,detach);
 d.append(make('p',tr('Mallien vertailumitat: taikuri n. 1,7, pupu n. 0,3 ja hattu n. 0,35 maailman yksikköä. Rakennusten ovet ja törmäykset ovat seuraavissa vaiheissa.',
 'Reference proportions: magician ~1.7, rabbit ~0.3 and hat ~0.35 world units. Doors and collision logic are next steps.')));
 parent.append(d);
}
window.AstralAttachmentD08a=Object.freeze({version:'D08a',MIN_SCALE,MAX_SCALE,cleanScale,cleanAttachment,
 center,getSocket,getSocketCandidates,createsCycle,apply,magician,hat,dimensions,steps,render});
})();