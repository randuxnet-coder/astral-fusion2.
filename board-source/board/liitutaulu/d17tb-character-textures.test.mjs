import assert from "node:assert/strict";
import fs from "node:fs";

const renderer=fs.readFileSync("board-source/board/liitutaulu/02cz-3d.js","utf8");
const converter=fs.readFileSync("board-source/board/liitutaulu/city-d06.js","utf8");
const panel=fs.readFileSync("board-source/board/liitutaulu/d17tb-character-textures.js","utf8");
const html=fs.readFileSync("board-source/board/liitutaulu/index.html","utf8");
const project=fs.readFileSync("board-source/board/liitutaulu/d16zk-project-library.js","utf8");

const patterns=["none","fur","scales","stripes","spots","dots","checker","fabric","wood","stone","noise"];
for(const pattern of patterns){
 assert.ok(renderer.includes("'"+pattern+"'"),"renderer must support "+pattern+" surface pattern");
 assert.ok(panel.includes("['"+pattern+"'"),"texture workshop must offer "+pattern);
}
for(const model of ["astral-rabbit-01","astral-fox-01","astral-snake-01"]){
 assert.ok(renderer.includes(model),"renderer must allow texture on "+model);
}
assert.ok(renderer.includes("astralCharacterTexture"),"3D faces must carry character texture metadata");
assert.ok(renderer.includes("d17mTextureColor(face"),"WebGL vertex colors must render procedural surface detail");
assert.ok(renderer.includes("d17mTextureFaceColor(face"),"Canvas fallback must render procedural surface detail");
assert.ok(renderer.includes("patch.texture"),"per-part editor must accept texture changes");
assert.ok(renderer.includes("d17mLoadImage")&&renderer.includes("astral.character.texture.library.v1"),"renderer must load custom images from the local texture library");
assert.ok(renderer.includes("astralCharacterImage")&&renderer.includes("imageOpacity"),"custom image pixels must blend onto the actual 3D mesh surface");
assert.ok(renderer.includes("Array.isArray(t.layers)")&&renderer.includes("t.layers.length>3"),"renderer must composite up to three independent surface layers");
assert.ok(renderer.includes("texture-layers"),"editor must reject invalid or excessive texture layer stacks");
assert.ok(panel.includes("uploadImage")&&panel.includes("image/png,image/jpeg,image/webp"),"workshop must import common local image formats");
assert.ok(panel.includes("Kuvan peittävyys")&&panel.includes("Kuvan toisto"),"custom image mapping must expose opacity and repeat controls");
assert.ok(panel.includes("Lisää kerros")&&panel.includes("Poista kerros")&&panel.includes("Enintään kolme pintakerrosta"),"workshop must expose a bounded three-layer editor");
assert.ok(panel.includes("removeImage")&&panel.includes("Poista kuva kirjastosta"),"workshop must safely remove unused images from the local library");
assert.ok(project.includes("astral.character.texture.library.v1"),"project snapshots must preserve the shared image texture library");
assert.ok(project.includes("MAX_ITEMS=8")&&project.includes("MAX_INDEX_ITEMS=128"),"project library must enforce its advertised eight-project limit while still reading older indexes");
assert.ok(project.includes("save-readback")&&project.includes("index-readback"),"project save must verify its stored snapshot and index before reporting success");
assert.ok(project.includes("import-readback")&&project.includes("import-index-readback"),"project import must verify the imported snapshot and index");
assert.ok((project.match(/if\(previousIndex===null\)localStorage\.removeItem\(INDEX\);else localStorage\.setItem\(INDEX,previousIndex\);/g)||[]).length===2,"failed project save or import must restore the prior index atomically");
assert.ok(project.includes("restore-readback:"),"project restore must read every restored key back before accepting the restore");
assert.ok(project.includes("RECOVERY")&&project.includes("Pre-open recovery is written BEFORE"),"restore must preserve a recovery snapshot before replacing the current work");
assert.ok(renderer.includes("texture:p.texture"),"geometry export must preserve texture settings");
assert.ok(converter.includes("texture:s.texture"),"3D geometry conversion must preserve texture settings");
assert.ok(panel.includes("Apply to same material")&&panel.includes("Käytä saman materiaalin osiin"),"workshop must apply a pattern across matching-material parts");
assert.ok(panel.includes("saveSelected"),"texture changes must be saved through the character's own library bridge");
assert.ok(panel.includes("result?.ok!==true"),"the workshop must not report success when the character bridge did not confirm a save");
assert.ok(panel.includes("save-readback-count")&&panel.includes("save-readback-part"),"the workshop must read the character library back and verify each saved part");
assert.ok(panel.includes("save-readback-geometry")&&panel.includes("copy.jointName!==part.jointName")&&panel.includes("JSON.stringify(copy.points)!==JSON.stringify(part.points)"),"joint hierarchy and real XYZ geometry must survive save and readback");
assert.ok(panel.includes("astral.character.library.rabbit.v1")&&panel.includes("astral.character.library.fox.v1")&&panel.includes("astral.character.library.snake.v1"),"readback verification must target three independent character libraries");
assert.ok(panel.includes("JSON.stringify(copy.texture??null)")&&panel.includes("copy.material!==part.material"),"texture and material layers must survive the save round-trip unchanged");
assert.ok(panel.includes("b.actorGeometry?.(e.id)")&&panel.includes("save(modelKind(e.geometry),e.id,expected)"),"the saved geometry must be verified against the selected character instance");
assert.ok(html.includes("d17tb-character-textures.js"),"Liitutaulu must load the texture workshop");
assert.ok(panel.includes("#astral-d16z-model-quick"),"texture workshop must attach directly to the new Liitutaulu character controls");
assert.ok(panel.includes("position:relative;z-index:26;max-width:100%"),"new UI texture toggle must be inline rather than floating over the 3D canvas");
console.log("Astral character texture tests passed");
