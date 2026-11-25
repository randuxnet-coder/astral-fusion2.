/* ALFA02: context help beside existing controls, no navigation or geometry changes. */
(()=>{'use strict';
const en=()=>document.documentElement.lang==='en',tr=(fi,eng)=>en()?eng:fi;
const entries=[
 ['astral-02cy-magnet','Magneetti 3D','3D magnet','Lukitsee valitun XYZ-pisteen. Valitse piste ja jatka tai muodosta geometria ankkurien avulla.','Locks a selected XYZ point. Select a point to continue or create geometry using anchors.'],
 ['b9-magnet-toggle','Magneetti 2D','2D magnet','Kohdistaa näkyvän piirtotason pisteisiin. Yhteisen syvyyshaun kehitys on kesken.','Snaps to points in the visible drawing plane. Shared depth search is still under development.'],
 ['d14c-terrain-action','Maaston muotoilu','Terrain sculpt','Valitse nosto, lasku tai tasoitus. Muuttaa XYZ-korkeuksia, ei pelkkää kuvaa.','Choose raise, lower or flatten. Changes XYZ heights, not just an image.'],
 ['teacher01-axis','XYZ-akseli','XYZ axis','X ja Z ovat vaakasuunnat, Y on korkeus. Vain valittu muokattava kohde liikkuu.','X and Z are horizontal; Y is height. Only the selected editable object moves.'],
 ['teacher01-object','Kohde','Object','Valitsee tarkasteltavan todellisen XYZ-kohteen. Etuprojektio ei ole erillinen piirros.','Selects the actual XYZ object to inspect. The front projection is not a separate drawing.']
];
function add(id,fi,eng,bodyFi,bodyEn){
 const control=document.getElementById(id);if(!control||!control.parentElement||document.getElementById('alfa-help-'+id))return;
 const holder=document.createElement('span');holder.className='alfa-help-holder';holder.id='alfa-help-'+id;
 const b=document.createElement('button');b.type='button';b.className='alfa-help-button';b.textContent='?';b.setAttribute('aria-label',tr('Ohje: '+fi,'Help: '+eng));b.setAttribute('aria-expanded','false');
 const p=document.createElement('span');p.className='alfa-help-pop';p.hidden=true;p.setAttribute('role','note');p.textContent=tr(bodyFi,bodyEn);p.id='alfa-help-text-'+id;b.setAttribute('aria-controls',p.id);
 b.addEventListener('click',e=>{e.stopPropagation();const next=p.hidden;for(const h of document.querySelectorAll('.alfa-help-pop:not([hidden])')){h.hidden=true;h.previousElementSibling?.setAttribute('aria-expanded','false');}p.hidden=!next;b.setAttribute('aria-expanded',String(next));});
 holder.append(b,p);control.insertAdjacentElement('afterend',holder);
}
const css=document.createElement('style');css.id='alfa02-help-css';css.textContent='.alfa-help-holder{display:inline-flex;flex:0 0 auto;align-items:center;position:relative;max-width:100%}.alfa-help-button{box-sizing:border-box;min-width:44px!important;min-height:44px!important;border-radius:50%!important;border:1px solid #b89b6d;background:#263b4e;color:#fff1c8;font-weight:700;touch-action:manipulation}.alfa-help-pop{display:block;position:absolute;z-index:2147483000;right:0;top:100%;width:min(240px,75vw);padding:9px;border:1px solid #b89b6d;border-radius:8px;background:#132b3c;color:#fff1d1;font:13px/1.4 system-ui;white-space:normal;overflow-wrap:anywhere;box-shadow:0 4px 12px #0008}.alfa-help-pop[hidden]{display:none!important}';
document.head.append(css);
const sync=()=>{for(const e of entries)add(...e);};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){for(const h of document.querySelectorAll('.alfa-help-pop:not([hidden])')){h.hidden=true;h.previousElementSibling?.setAttribute('aria-expanded','false');}}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{sync();new MutationObserver(sync).observe(document.body,{childList:true,subtree:true});},{once:true});else{sync();new MutationObserver(sync).observe(document.body,{childList:true,subtree:true});}
})();
