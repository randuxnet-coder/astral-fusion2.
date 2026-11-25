/* Astral 02BH – private, cumulative-year history as 10-contribution transparent SVG layers.
 * A frame is a composited layer of precisely ten consecutive annual publications.
 * Year playback overlays frame layers in sequence; per-day source events remain authoritative.
 * No user can delete through the public endpoint. All mutations use server-only tokens. */
export const FRAME_SIZE=10;
export const sequencePath=year=>`rabbit-board/meta/v1/${year}/sequence.json`;
export const framePath=(year,end)=>`rabbit-board/frames/v1/${year}/${String(end).padStart(6,'0')}.svg`;
export const frameEndForPosition=position=>Math.ceil(position/FRAME_SIZE)*FRAME_SIZE;
export const safeYear=year=>Number.isInteger(year)&&year>=2026&&year<=2100;
export function appendPublication(old,ref){
 if(!ref||typeof ref.id!=='string'||!/^[0-9a-f-]{36}$/i.test(ref.id)||!/^\d{4}-\d\d-\d\d$/.test(ref.day))throw Error('invalid_publication_ref');
 const refs=Array.isArray(old?.refs)?old.refs:[];
 const suppressed=Array.isArray(old?.suppressed)?old.suppressed:[];
 const current=refs.findIndex(x=>x.id===ref.id);
 if(current!==-1)return {document:{version:1,refs,suppressed},position:current+1,appended:false};
 if(refs.length>=50000)throw Error('year_capacity');
 const next=[...refs,{id:ref.id,day:ref.day}];
 return {document:{version:1,refs:next,suppressed},position:next.length,appended:true};
}
export function refsForFrame(doc,end){
 if(!Number.isInteger(end)||end<FRAME_SIZE||end%FRAME_SIZE)throw Error('invalid_frame');
 const refs=Array.isArray(doc?.refs)?doc.refs:[];
 if(end>refs.length)throw Error('frame_incomplete');
 return refs.slice(end-FRAME_SIZE,end);
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const bounded=v=>Number.isFinite(v)&&v>=0&&v<=480;
export function renderFrameSvg(refs,entries,year,end){
 if(refs.length!==FRAME_SIZE||!safeYear(year)||end%FRAME_SIZE)throw Error('invalid_frame_data');
 const paths=[],messages=[];
 refs.forEach((ref,i)=>{
  const e=entries.get(ref.id);if(!e)return; // admin-deleted entries never reappear
  for(const seg of e.segments||[]){
   if(!Array.isArray(seg)||seg.length!==5)continue;
   const v=seg.map(Number);if(v.some(x=>!Number.isFinite(x))||!bounded(v[0])||!bounded(v[2])||v[1]<0||v[1]>210||v[3]<0||v[3]>210||v[4]<1||v[4]>9.5)continue;
   paths.push(`<path d="M${v[0]} ${v[1]}L${v[2]} ${v[3]}" stroke="#a9d1de" stroke-width="${v[4]}" fill="none" stroke-linecap="round" opacity=".78"/>`);
  }
  if(typeof e.message==='string'&&e.message){messages.push(`<text x="8" y="${14+messages.length*13}" font-family="sans-serif" font-size="9" fill="#f2e3ac">${esc(e.message.slice(0,120))}</text>`);}
 });
 return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="480" height="210" viewBox="0 0 480 210" role="img" aria-label="Astral ${year} frame ${end}"><g>${paths.join('')}</g><g>${messages.slice(0,10).join('')}</g></svg>`;
}
export function suppressFrame(doc,end){
 refsForFrame(doc,end);const old=Array.isArray(doc.suppressed)?doc.suppressed:[];
 return {...doc,suppressed:[...new Set([...old,end])].sort((a,b)=>a-b)};
}
export function visibleFrames(doc){
 const refs=Array.isArray(doc?.refs)?doc.refs:[],excluded=new Set(doc?.suppressed||[]),out=[];
 for(let end=FRAME_SIZE;end<=refs.length;end+=FRAME_SIZE)if(!excluded.has(end))out.push(end);
 return out;
}
