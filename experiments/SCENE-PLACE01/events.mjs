// Resolve recorded events against the shared clock, without wall-clock timers.
export function resolveEvents(clips,events,time){
 if(!Number.isFinite(time)||time<0)throw Error('invalid time');
 const ids=new Set();
 for(const c of clips){if(!c.id||ids.has(c.id))throw Error('duplicate scene');ids.add(c.id);}
 const resolved=[];
 for(const c of clips){
  if(!c.trigger){resolved.push({...c});continue;}
  const t=c.trigger;
  if(!t.type||!t.actor||!t.source||t.source===c.id||!ids.has(t.source))throw Error('invalid trigger');
  const matches=events.filter(e=>e.type===t.type&&e.actor===t.actor&&e.source===t.source&&Number.isFinite(e.time)&&e.time>=0&&e.time<=time);
  if(matches.length)resolved.push({...c,start:Math.min(...matches.map(e=>e.time))});
 }
 return resolved;
}
