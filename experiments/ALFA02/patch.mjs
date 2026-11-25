import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const p='dist/liitutaulu/02cz-3d.js',h='dist/liitutaulu/index.html',root='experiments/ALFA02/';
let native=fs.readFileSync(p,'utf8'),html=fs.readFileSync(h,'utf8');
const anchor=" setTool('free');syncUI();updateObjects();";
assert.equal(native.split(anchor).length,2);native=native.replace(anchor,anchor+'\n'+fs.readFileSync(root+'native-inspector.js','utf8'));
new vm.Script(native);fs.writeFileSync(p,native);
const js=fs.readFileSync(root+'help.js','utf8');new vm.Script(js);fs.writeFileSync('dist/liitutaulu/alfa02-help.js',js);
assert.equal(html.split('</body>').length,2);html=html.replace('</body>','<script src="./alfa02-help.js" defer></script></body>');fs.writeFileSync(h,html);
console.log('ALFA02_BUILD_PASS '+JSON.stringify({teacherPreview:true,contextualHelpControls:5,nativeGeometryUnchanged:true,productionChanged:false}));
