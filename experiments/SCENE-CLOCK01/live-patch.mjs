import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { schedule } from './schedule.mjs';
import { ownership } from './ownership.mjs';

function sceneClock(shark = 8, ufo = 80) {
  const clips = [
    { id: 'circus', start: 0, duration: 80, actors: ['magician','assistant','rabbit','dragon'] },
    { id: 'shark', start: shark, duration: 78, actors: ['shark'] },
    { id: 'ufo', start: ufo, duration: 40, actors: ['magician','assistant','rabbit','ship'] }
  ];
  // Ownership can change only at clip boundaries. Check every start before play.
  for (const { start } of clips) {
    if (ownership(clips, start).conflicts.length) throw Error('actor-conflict');
  }
  const duration = Math.max(...clips.map(c => c.start + c.duration));
  function sample(id, time, nativeStart) {
    const clip = schedule(clips, time).find(c => c.id === id);
    return clip.state === 'waiting' ? nativeStart - 1 : nativeStart + clip.localTime;
  }
  return { duration, sample, clips };
}

const clock = sceneClock();
assert.deepEqual(schedule(clock.clips, 10).map(c => c.state), ['active','active','waiting']);
assert.equal(clock.sample('shark', 7, 42), 41);
assert.equal(clock.sample('shark', 8, 42), 42);
assert.equal(clock.sample('shark', 15, 42), 49);
assert.equal(clock.sample('shark', 100, 42), 120);
assert.equal(clock.sample('shark', 15, 42), 49);
assert.equal(clock.sample('ufo', 84, 80), 84);
assert.equal(sceneClock(4, 94).duration, 134);
assert.equal(sceneClock(4, 94).sample('ufo', 100, 80), 86);
assert.throws(() => sceneClock(0, 79), /actor-conflict/);
assert.throws(() => sceneClock(NaN, 80));

function install() {
  if (!new URLSearchParams(location.search).has('clock07') ||
      new URLSearchParams(location.search).get('seikkailu01') !== '1' ||
      !window.AstralPreviewStorageUI03b?.isolated) return;
  const fi = !document.documentElement.lang.startsWith('en');
  const tr = (a,b) => fi ? a : b;
  let active;
  function mount() {
    if (active) return;
    active = sceneClock();
    const animator = window.AstralAnimator;
    const panel = document.createElement('details');
    panel.style.cssText = 'position:fixed;left:8px;bottom:76px;z-index:1401;background:#19232e;color:white;padding:8px;max-width:90vw;max-height:55vh;overflow:auto';
    function add(tag, label, parent = panel) {
      const node = document.createElement(tag);
      node.textContent = label;
      parent.append(node);
      return node;
    }
    add('summary',tr('Yhteinen aikajana','Shared timeline'));
    add('p',tr('Sirkus 0–80 s','Circus 0–80 s'));
    function startInput(label, value) {
      const row = add('div','');
      const control = add('input','',add('label',label+' ',row));
      Object.assign(control,{type:'number',min:'0',max:'120',step:'1',value});
      return control;
    }
    const shark = startInput(tr('Hain alku (s)','Shark start (s)'),8);
    const ufo = startInput(tr('UFOn alku (s)','UFO start (s)'),80);
    const status = add('output','');
    status.setAttribute('aria-live','polite');
    const seek = add('input','');
    Object.assign(seek,{type:'range',min:'0',step:'0.1',max:'120',value:'0'});
    seek.setAttribute('aria-label',tr('Esitysaika','Show time'));
    const time = add('output','');
    const read = () => Number(seek.value);
    const sync = t => { seek.value = t; time.textContent = t.toFixed(1)+' / '+active.duration+' s'; };
    seek.oninput = () => animator.previewAt(read());
    const button = (label, fn) => { const b=add('button',label); b.type='button'; b.onclick=fn; };
    button(tr('Toista / tauko','Play / pause'),() => animator.play());
    button(tr('Alkuun','Reset'),() => animator.previewAt(0));
    function change() {
      try {
        if (![shark,ufo].every(el => el.value !== '' && el.checkValidity())) throw Error('range');
        const next = sceneClock(shark.valueAsNumber,ufo.valueAsNumber);
        active = next;
        seek.max = String(next.duration);
        animator.previewAt(Math.min(read(),next.duration));
        status.textContent = '';
      } catch (error) {
        [shark.value,ufo.value] = active.clips.slice(1).map(c => c.start);
        status.textContent = error.message === 'actor-conflict'
          ? tr('Sirkus käyttää matkustajia 80 sekuntiin asti.','The circus uses the passengers until 80 s.')
          : tr('Valitse kokonainen sekunti väliltä 0–120.','Choose a whole second from 0 to 120.');
      }
    }
    shark.onchange = ufo.onchange = change;
    document.body.append(panel);
    window.AstralClock07.sync = sync;
    sync(0);
  }
  window.AstralClock07 = {
    mount, duration: () => active?.duration,
    sample: (id,t,origin) => active ? active.sample(id,t,origin) : t
  };
}

const dir = 'dist/liitutaulu/';
function patch(file, edits) {
  const path = dir + file;
  let src = fs.readFileSync(path,'utf8');
  for (const [anchor, replacement] of edits) {
    assert.equal(src.split(anchor).length,2,file+' '+anchor);
    src = src.replace(anchor,() => replacement);
  }
  if (file.endsWith('.js')) new vm.Script(src);
  fs.writeFileSync(path,src);
}
const runtime = [schedule,ownership,sceneClock].map(fn => fn.toString()).join('\n')+'\n('+install.toString()+')();';
new vm.Script(runtime);
patch('index.html',[['</body>','<script>(()=>{'+runtime+'})();</script></body>']]);
patch('animator-d05a.js',[
  ['function timelineLength(){return','function timelineLength(){return window.AstralClock07?.duration() ||'],
  ['function redraw(){','function redraw(){\n window.AstralClock07?.sync?.(t);'],
  ["return {ok:true,duration:timelineLength(),scene:'seikkailu01-complete-timeline'", "window.AstralClock07?.mount();\n return {ok:true,duration:timelineLength(),scene:'seikkailu01-complete-timeline'"]
]);
patch('02cz-3d.js',[
  ['adventureSeek?.(globalTime)',"adventureSeek?.(window.AstralClock07?.sample('shark',globalTime,42) ?? globalTime)"],
  ['adventureFrame(globalTime)',"adventureFrame(window.AstralClock07?.sample('ufo',globalTime,80) ?? globalTime)"]
]);
console.log('SCENE-CLOCK07: stagger, ownership, native sampling, seek and build anchors passed');
