/* Astral D07d — child-friendly animation workflow, existing XYZ scene only.
   Uses the original editor, bridge, animator and local scene persistence. */
(()=>{'use strict';
if(window.AstralPlayD07d)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const btn=(fi,en,fn)=>{const n=document.createElement('button');n.type='button';n.textContent=tr(fi,en);n.onclick=fn;return n};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const motions=Object.freeze([
 {id:'hop',fi:'🐇 Loiki',en:'🐇 Hop'},
 {id:'walk',fi:'🚶 Kävele',en:'🚶 Walk'},
 {id:'run',fi:'🏃 Juokse',en:'🏃 Run'},
 {id:'idle',fi:'😌 Ole paikallaan',en:'😌 Stay still'},
 {id:'fly',fi:'🐉 Lennä',en:'🐉 Fly',dragon:true}
]);
function isDragon(id){return typeof id==='string'&&id.startsWith('dragon:');}
function circlePoints(dragon){
 const center=[0,dragon?.75:-.26,0],rad=dragon?.95:.55;
 return Array.from({length:9},(_,i)=>{const a=i*2*Math.PI/8;return [
  +(center[0]+rad*Math.cos(a)).toFixed(5)||0,
  +(center[1]+(dragon?.20*Math.sin(a*2):0)).toFixed(5)||0,
  +(center[2]+rad*Math.sin(a)).toFixed(5)||0];});
}
function addCircle(owner){
 if(typeof owner!=='string'||!owner||!window.AstralAnimationBridge?.resolve?.(owner))return null;
 const routes=window.AstralRoutesD07a;if(!routes)return null;
 const id=routes.create(owner);if(!id)return null;
 for(const point of circlePoints(isDragon(owner))){if(!routes.append(id,point)){routes.deleteRoute(id);return null;}}
 return id;
}
function render(parent,ctx){
 const entry=ctx.entry?.(),entries=ctx.entries?.()||[];
 const root=el('div','astral-play-simple');root.id='astral-play-simple';parent.append(root);
 const title=el('strong','',tr('✨ Tehdään animaatio!','✨ Make an animation!'));root.append(title);
 const intro=el('p','anim-note',tr('1. Valitse hahmo · 2. Valitse liike · 3. Katso!','1. Pick a character · 2. Pick a move · 3. Watch!'));root.append(intro);
 const characters=el('div','astral-play-row');root.append(characters);
 for(const e of entries.slice(0,10)){
  const actor=window.AstralAnimationBridge?.resolve?.(e.id);if(!actor)continue;
  const name=isDragon(e.id)?tr('🐉 Lohikäärme','🐉 Dragon'):/jänö|rabbit/i.test(actor.name)?tr('🐇 Jänö','🐇 Rabbit'):actor.name;
  const b=btn(name,name,()=>ctx.select?.(e.id));b.setAttribute('aria-pressed',String(entry?.id===e.id));characters.append(b);
 }
 if(!entries.length){
  const note=el('p','anim-note',tr('Aloita lisäämällä hahmo tai avaa kaupunki.','Start with a character or open the city.'));root.append(note);
 }
 const add=el('div','astral-play-row');root.append(add);
 add.append(btn('🎬 Kohtausketju','🎬 Scene sequence',()=>ctx.sequence?.()));
 add.append(btn('🎩 Taikatemppu','🎩 Magic trick',()=>ctx.magic?.()));
 add.append(btn('🎪 Sirkus','🎪 Circus',()=>ctx.circus?.()));
 add.append(btn('＋ 🐇 Jänö','＋ 🐇 Rabbit',()=>ctx.addRabbit?.()),
  btn('＋ 🐉 Lohikäärme','＋ 🐉 Dragon',()=>ctx.addDragon?.()),
  btn('🏙 Kaupunki','🏙 City',()=>ctx.openCity?.()));
 if(!entry){root.append(el('p','anim-note',tr('Valitse hahmo, niin liikkeet tulevat näkyviin.','Choose a character to reveal moves.')));return;}
 const moveTitle=el('p','anim-note',tr('Valitse liike','Choose a move'));root.append(moveTitle);
 const options=el('div','astral-play-row');root.append(options);
 for(const spec of motions){if(spec.dragon&&!isDragon(entry.id))continue;
  const b=btn(spec.fi,spec.en,()=>ctx.setClip?.(spec.id));
  b.setAttribute('aria-pressed',String(entry.clip===spec.id));options.append(b);
 }
 root.append(el('p','anim-note',tr('Haluatko hahmon liikkuvan pitkin polkua?','Want your character to follow a path?')));
 const capture=el('div','astral-play-row');root.append(capture);
 const recording=window.AstralGestureD07e?.status?.().armed;
 capture.append(btn(recording?'✖ Peruuta tallennus':'🎥 Tartu ja liikuta',
  recording?'✖ Cancel recording':'🎥 Grab and move',()=>ctx.record?.()));
 if(recording){root.append(el('p','anim-note',tr('Tartu hahmon vartaloon ja kuljeta sitä sormella. Vapauta sormi, niin sama 3D-reitti tallentuu.',
 'Touch the character and drag it. Release to save the same editable 3D path.')));return;}
 const joint=el('div','astral-play-row');root.append(joint);
 const jointRecorder=window.AstralJointD07f,armed=jointRecorder?.status?.().armed;
 joint.append(btn(armed?'✖ Peruuta nivelen liike':'🐾 Liikuta osaa',armed?'✖ Cancel joint recording':'🐾 Move a part',()=>ctx.recordJoint?.()));
 const revert=btn('↶ Kumoa nivel','↶ Undo joint',()=>ctx.undoJoint?.());revert.disabled=!ctx.canUndoJoint?.();joint.append(revert);
 if(armed){
  root.append(el('p','anim-note',tr('Koske korvaan, tassuun, siipeen tai muuhun osaan. Vedä sormella ja vapauta.','Touch an ear, paw, wing or other part. Drag and release.')));
  return;
 }
 const axes=el('details');const axesSummary=el('summary','',tr('Lisävalinta: nivelen kiertosuunta','More: joint rotation axis'));
 axes.append(axesSummary);
 const axisRow=el('div','astral-play-row');for(const x of ['x','y','z']){
  const button=btn(tr('Akseli ','Axis ')+x.toUpperCase(),tr('Axis ')+x.toUpperCase(),()=>{jointRecorder?.selectAxis?.(x);ctx.notify?.(tr('Valittu kiertoakseli ','Selected rotation axis ')+x.toUpperCase());});
  button.setAttribute('aria-pressed',String(jointRecorder?.status?.().axis===x));axisRow.append(button);
 }axes.append(axisRow);root.append(axes);
 const pathRow=el('div','astral-play-row');root.append(pathRow);
 pathRow.append(btn('🖍 Piirrä polku','🖍 Draw a path',()=>ctx.drawRoute?.()),
  btn('✨ Tee kierros','✨ Make a loop',()=>{
   const routeId=addCircle(entry.id);if(routeId)ctx.follow?.(routeId);else ctx.notify?.(tr('Reittiä ei voitu lisätä.','Could not add a route.'));
  }),
  btn('↩ Ei polkua','↩ No path',()=>ctx.noRoute?.()));
 const actions=el('div','astral-play-row');root.append(actions);
 const watch=btn('▶ Katso animaatio','▶ Watch animation',()=>ctx.play?.());watch.className='astral-play-main';actions.append(watch);
 actions.append(btn('⚙ Tarkat työkalut','⚙ More tools',()=>ctx.advanced?.()));
 root.append(el('p','anim-note',tr('Muutokset tallentuvat tähän kohtaukseen. Voit aina muuttaa liikettä tai piirtää uuden polun.',
  'Changes are saved with the scene. You can always choose another move or draw another path.')));
}
window.AstralPlayD07d=Object.freeze({version:'D07d',motions,circlePoints,addCircle,render});
})();