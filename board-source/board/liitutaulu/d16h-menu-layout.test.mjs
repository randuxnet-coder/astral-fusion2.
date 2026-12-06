import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL(".", import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), "utf8");
const quickTools = read("d16h-menus.js");
const topNav = read("d16y-top-nav.js");
const visibleCharacters = read("d16z-visible-characters.js");
const modelPanel = read("k04h-template.js");

assert.match(quickTools, /body#astral-3d-active\.d16c-expanded #astral-d16h-menu\{display:grid!important\}/);
assert.match(quickTools, /body#astral-3d-active\.d16c-expanded #board-3d-choice\{display:none!important\}/);
assert.match(quickTools, /body:not\(#astral-3d-active\) #astral-d16h-menu\{display:none!important\}/);

assert.match(topNav, /exclusive\(outfitPanel,tricks,trickPanel\)/);
assert.match(topNav, /exclusive\(trickPanel,outfits,outfitPanel\)/);
assert.match(topNav, /closeIfOpen\(modelToggle,models\)/);
assert.match(topNav, /closeIfOpen\(outfits,outfitPanel\);closeIfOpen\(tricks,trickPanel\)/);
assert.match(topNav, /const models=\$\('k04h-panel'\),modelToggle=\$\('k04h-toggle'\);\s*closeIfOpen\(modelToggle,models\);/);

assert.match(visibleCharacters, /#astral-d16s,body#astral-3d-active #astral-animation-browser-d16r\{top:calc\(14\.5% \+ 92px\)!important;left:5\.5%!important;z-index:2100!important\}/);
assert.match(visibleCharacters, /#k04h-panel\{top:calc\(14\.5% \+ 92px\)!important;z-index:2100!important/);
assert.match(modelPanel, /panel\.hidden=!panel\.hidden/);

assert.match(visibleCharacters, /async function addLibraryCharacter\(kind\)[\s\S]*?hideOther\(\);/);
assert.match(visibleCharacters, /quick\.append\(heading,row\)/);
assert.match(visibleCharacters, /panel\.append\(quick,details\)/);
assert.equal((visibleCharacters.match(/id='astral-d16z-model-quick'/g) ?? []).length, 1);

console.log("Astral Liitutaulu menu overlap tests passed");
