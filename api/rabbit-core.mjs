/* Shared Astral Rabbit board: isolated from physics and Tarot. */
export const TIMEZONE='Europe/Helsinki';
export const MAX_MARKS_PER_DAY=120;
export const MAX_SEGMENTS=160;
export function helsinkiDay(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return `${parts.year}-${parts.month}-${parts.day}`;
}
export function validDay(day,year){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day.slice(0,4)!==String(year))return false;
 const parsed=new Date(day+'T12:00:00Z');return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===day;
}
export function dayPath(year,day){return `rabbit-board/v1/${year}/${day}.json`;}
export function validateMark(body){
 if(!body||typeof body!=='object'||Array.isArray(body))throw Error('invalid_object');
 if(!Array.isArray(body.segments)||body.segments.length>MAX_SEGMENTS)throw Error('invalid_segments');
 const round=v=>Math.round(v*100)/100;
 const segments=body.segments.map(seg=>{
  if(!Array.isArray(seg)||seg.length!==5)throw Error('invalid_geometry');const v=seg.map(Number);
  if(v.some(n=>!Number.isFinite(n))||v[0]<0||v[0]>480||v[1]<0||v[1]>210||v[2]<0||v[2]>480||v[3]<0||v[3]>210||v[4]<1||v[4]>9.5)throw Error('invalid_geometry');
  return v.map(round);
 });
 const message=String(body.message??'').trim();if(message.length>120||/[<>\x00-\x1f]/.test(message))throw Error('invalid_message');if(!segments.length&&!message)throw Error('empty_post');
 return {segments,message};
}
export function makeEntry(input,at=new Date(),id){return {id:id??crypto.randomUUID(),at:at.toISOString(),...validateMark(input)};}
export function appendDay(doc,entry){
 const current=doc&&typeof doc==='object'&&Array.isArray(doc.entries)?doc.entries:[];
 if(current.length>=MAX_MARKS_PER_DAY)throw Error('day_capacity');
 if(current.some(x=>x.id===entry.id))return doc;
 return {version:1,entries:[...current,entry]};
}
