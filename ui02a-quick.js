(()=>{'use strict';
if(!location.hostname.endsWith('-randuxnet-4977.vercel.app')||new URLSearchParams(location.search).get('sharkTest')!=='1'||new URLSearchParams(location.search).get('placeTest')!=='1')return;
const $=id=>document.getElementById(id),tr=(fi,en)=>document.documentElement.lang==='en'?en:fi,P=window.AstralQuickPolicyUI02a,providers=new Map();let bar,buttons,caption,stage,last='',current=null,ro;
const css=document.createElement('style');css.textContent=[
'#stage>#ui02a-quick{position:absolute!important;left:2%!important;right:2%!important;bottom:var(--ui01b-dock-space,25%)!important;z-index:3200!important;box-sizing:border-box;background:#142b40f7;color:#ffedc8;border:1px solid #d1b779;border-radius:10px;padding:4px;display:flex;flex-direction:column;gap:3px;max-width:96%;pointer-events:auto}',
'#stage>#ui02a-quick[hidden]{display:none!important}',
'#ui02a-quick .ui02a-caption{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 3px;color:#e7d1a9}',
'#ui02a-quick .ui02a-actions{display:flex;align-items:stretch;gap:4px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin}',
'#ui02a-quick button{position:static!important;flex:1 0 auto!important;width:auto!important;min-width:54px!important;max-width:none!important;min-height:36px!important;height:auto!important;font-size:11px!important;line-height:1.15!important;padding:5px 7px!important;background:#28465c!important;color:#ffedc8!important;border:1px solid #a78e60!important;border-radius:7px!important;white-space:nowrap!important;touch-action:manipulation}',
'#ui02a-quick button[aria-pressed=true]{background:#476d59!important;border-color:#a6d1b1!important}',
'#ui02a-quick button:disabled{opacity:.42!important}',
'body#astral-3d-active.sh01e-compact.ui02a-active #stage #board-wrap{bottom:calc(var(--ui01b-dock-space,25%) + var(--ui02a-space,0px))!important;height:auto!important}',
'@media(max-height:480px){#ui02a-quick .ui02a-caption{display:none}#ui02a-quick button{min-height:32px!important}}'
].join('\n');document.head.append(css);
function register(id,provider){providers.set(id,provider);return true;}
function measure(){if(!stage||!bar||bar.hidden)return;const h=Math.ceil(bar.getBoundingClientRect().height+5)+'px';if(stage.style.getPropertyValue('--ui02a-space')!==h)stage.style.setProperty('--ui02a-space',h);}
function mount(){if(bar?.isConnected)return true;stage=$('stage');if(!stage)return false;bar=document.createElement('section');bar.id='ui02a-quick';bar.hidden=true;bar.setAttribute('aria-label',tr('Pikatyökalut','Quick tools'));caption=document.createElement('div');caption.className='ui02a-caption';buttons=document.createElement('div');buttons.className='ui02a-actions';bar.append(caption,buttons);stage.append(bar);if(typeof ResizeObserver==='function'){ro?.disconnect();ro=new ResizeObserver(measure);ro.observe(bar);}last='';return true;}
function dockToggle(){const b=$('ui01b-dock-toggle');if(b&&!b.disabled)b.click();}
function tick(){if(!mount())return;const dock=$('sh01e-dock'),body=document.body,available=body.id==='astral-3d-active'&&body.classList.contains('sh01e-compact')&&!!dock&&!dock.hidden;
let next=null;if(available){try{next=P.normalize(P.choose([...providers.values()]));}catch(e){console.warn('UI02a provider',e);}}
if(next)next.actions.push({id:'details',label:dock.classList.contains('ui01b-collapsed')?tr('Työkalut','Tools'):tr('Pienennä','Collapse'),disabled:!$('ui01b-dock-toggle'),pressed:false,run:dockToggle});
current=next;const key=P.signature(next),show=!!next&&next.actions.length>0;if(bar.hidden===show)bar.hidden=!show;if(body.classList.contains('ui02a-active')!==show)body.classList.toggle('ui02a-active',show);
if(!show){last='';return;}if(key!==last){last=key;caption.textContent=next.title;const existing=new Map(Array.from(buttons.children,b=>[b.dataset.id,b]));const wanted=new Set();for(const a of next.actions){wanted.add(a.id);let b=existing.get(a.id);if(!b){b=document.createElement('button');b.type='button';b.dataset.id=a.id;b.onclick=()=>{const v=current?.actions.find(x=>x.id===b.dataset.id);if(v&&!v.disabled){v.run();tick();}};buttons.append(b);}if(b.textContent!==a.label)b.textContent=a.label;if(b.disabled!==a.disabled)b.disabled=a.disabled;if(b.getAttribute('aria-pressed')!==String(a.pressed))b.setAttribute('aria-pressed',String(a.pressed));}for(const b of Array.from(buttons.children))if(!wanted.has(b.dataset.id))b.remove();const order=next.actions.map(a=>a.id).join('|');if(Array.from(buttons.children,b=>b.dataset.id).join('|')!==order){for(const a of next.actions){const b=Array.from(buttons.children).find(v=>v.dataset.id===a.id);buttons.append(b);}}}
measure();}
window.AstralQuickUI02a=Object.freeze({register});
function boot(){tick();setInterval(tick,180);window.addEventListener('resize',measure,{passive:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();