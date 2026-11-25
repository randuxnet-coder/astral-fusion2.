import fs from 'node:fs';import assert from 'node:assert/strict';import cp from 'node:child_process';import vm from 'node:vm';
const d='dist/liitutaulu/',menuPath=d+'ui01c.js',htmlPath=d+'index.html';let menu=fs.readFileSync(menuPath,'utf8'),html=fs.readFileSync(htmlPath,'utf8');
function once(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,140));return s.replace(a,b);}
// Reuse the existing UI01c owner and native menu triggers. No additional controller.
menu=once(menu,"let requested=null;let closing=","let requested=null,launchers=null;let closing=");
menu=once(menu,"function mark(g){if(ui03){","function mark(g){if(ui03&&launchers){launchers.hidden=!!g;for(const b of launchers.children){const x=groups.find(v=>v.key===b.dataset.menu);b.disabled=!$(x?.panel)||!!x.toggle&&!$(x.toggle);}}if(ui03){");
menu=once(menu,"bar.append(close,back);stage.append(bar);","bar.append(close,back);if(ui03){launchers=document.createElement('div');launchers.id='ui03-menu-launchers';const labels={models:tr('Mallit','Models'),tools:tr('Työkalut','Tools'),outfits:tr('Asusteet','Outfits'),tricks:tr('Animaatiot','Animations'),ufo:'UFO',edit:tr('Muokkaa','Edit'),dock:tr('Pikatyökalut','Quick tools'),notes:tr('Muistiinpanot','Notes')};for(const g of groups){const b=document.createElement('button');b.type='button';b.dataset.menu=g.key;b.textContent=labels[g.key];b.onclick=()=>{closeOthers(g);requested=g;active=g;if(g.kind==='details'){const e=$(g.panel);if(e)e.open=true;}else{const t=$(g.toggle);if(t&&!open(g))t.click();}schedule();};launchers.append(b);}bar.prepend(launchers);bar.setAttribute('popover','manual');}stage.append(bar);");
menu=once(menu,"document.body.classList.toggle('ui01c-menu-mode',now);","document.body.classList.toggle('ui01c-menu-mode',now);if(ui03&&bar.showPopover){if(now&&!bar.matches(':popover-open'))bar.showPopover();else if(!now&&bar.matches(':popover-open'))bar.hidePopover();}");
menu=once(menu,"if(!now){if(entered){closeOthers();mark(null);}entered=false;return;}","if(!now){if(entered){closeOthers();mark(null);if(ui03)for(const g of groups){const el=$(g.panel);if(el)el.inert=false;}}entered=false;return;}");
menu=once(menu,"document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+' #ui01c-bar{position:fixed!important;inset:0 0 auto!important;margin:0!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;display:flex!important;flex-wrap:wrap!important;background:#142b40f7;color:#fff0cf;border:0;border-bottom:1px solid #bea879;padding:6px!important;z-index:2147483000!important}',prefix+' #ui01c-bar button{min-height:44px!important;min-width:44px!important}', '#ui03-menu-launchers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;flex:1 0 100%}', '#ui03-menu-launchers[hidden]{display:none!important}', '#ui03-menu-launchers button{min-width:0!important;white-space:normal!important;font-size:11px!important}',prefix+' #board-3d-choice,'+prefix+' #astral-d16h-head{visibility:hidden!important;pointer-events:none!important}',prefix+' #ui01c-bar[popover]:not(:popover-open){display:none!important}'].join('\\n');document.head.append(css);");
fs.writeFileSync(menuPath,menu);cp.execFileSync(process.execPath,['--check',menuPath]);
// Install preview-scoped storage before ANY native board script can run.
const storage=fs.readFileSync('experiments/UI03b/preview-storage.js','utf8');
const guard="(location.hostname.endsWith('-randuxnet-4977.vercel.app')||['127.0.0.1','localhost'].includes(location.hostname))&&['uiTest','sharkTest','placeTest'].every(k=>new URLSearchParams(location.search).get(k)==='1')";
const inline='if('+guard+'){'+storage+'}\n';
// Validate the actual embedded script, not just its original source file.
new vm.Script(inline,{filename:'ui03-preview-storage.inline.js'});
assert.ok(html.includes('<head>'));html=once(html,'<head>','<head>\n<script id="ui03-preview-storage">'+inline+'</script>');
const inserted=html.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/)?.[1];assert.equal(inserted,inline);new vm.Script(inserted);
fs.writeFileSync(htmlPath,html);
cp.execFileSync(process.execPath,['--check','experiments/UI03b/preview-storage.js']);
console.log('UI03b INTEGRATION PASS: unified existing menu launcher and isolated preview storage; physical browser pending');
